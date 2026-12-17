from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
import re

from fastapi import FastAPI, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session

from .core.database import Base, engine, get_db, run_safe_migrations
from .models import User, Inventory, ChatConversation, ChatMessage, Attachment, ExaminationAttempt, AdventureEvent, BattleHistory
from .data.catalog import ABILITIES, POWERS
from .data.examinations import EXAMINATIONS
from .services.ai_service import build_system_prompt, get_provider
from .services.attachment_service import safe_delete_file, save_upload_file
from .services.document_service import extract_document_text, select_relevant_chunks
from .services.video_service import extract_video_frames_base64
from .services.voice_service import (
    get_voice_status,
    list_available_voices,
    synthesize_speech_wav,
    transcribe_audio_bytes,
)
from .core.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    run_safe_migrations()
    db = next(get_db())
    if not db.query(User).first():
        db.add(User(username="Straw Voyager", title="Rookie Navigator", bounty=0))
    for power in POWERS:
        if not db.query(Inventory).filter_by(power_id=power["id"]).first():
            db.add(Inventory(power_id=power["id"], status="locked"))
    db.commit()
    db.close()
    yield


app = FastAPI(title="GRAND LINE API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str = ""
    conversation_id: int | None = None
    power_ids: list[str] = []
    ability: str | None = None
    attachment_ids: list[int] = []


def _serialize_attachment(att: Attachment) -> dict:
    return {
        "id": att.id,
        "conversation_id": att.conversation_id,
        "message_id": att.message_id,
        "original_filename": att.original_filename,
        "mime_type": att.mime_type,
        "file_extension": att.file_extension,
        "file_size": att.file_size,
        "media_type": att.media_type,
        "url": f"/api/attachments/{att.id}/file",
        "created_at": att.created_at.isoformat() if att.created_at else None,
    }


class EquipRequest(BaseModel):
    power_id: str
    equip: bool


class ExamSubmit(BaseModel):
    power_id: str
    answers: list[int]


@app.get("/api/profile")
def profile(db: Session = Depends(get_db)):
    user = db.query(User).first()
    owned = db.query(Inventory).filter(Inventory.status != "locked").count()
    attempts = db.query(ExaminationAttempt).count()
    return {"username": user.username, "title": user.title, "bounty": user.bounty, "unlocked": owned, "examinations": attempts}


@app.get("/api/powers")
def powers(db: Session = Depends(get_db)):
    inventory = {item.power_id: item for item in db.query(Inventory).all()}
    result = []
    for power in POWERS:
        item = inventory[power["id"]]
        result.append({**power, "status": item.status, "equipped": item.equipped})
    return result


@app.post("/api/powers/equip")
def equip(request: EquipRequest, db: Session = Depends(get_db)):
    power = db.query(Inventory).filter_by(power_id=request.power_id).first()
    if not power or power.status == "locked":
        raise HTTPException(403, "Power is locked")
    power_type = next((p["type"] for p in POWERS if p["id"] == request.power_id), None)
    if request.equip:
        for item in db.query(Inventory).all():
            item_type = next((p["type"] for p in POWERS if p["id"] == item.power_id), None)
            if item_type == power_type:
                item.equipped = False
        power.equipped = True
        action = "equipped"
    else:
        power.equipped = False
        action = "unequipped"
    db.commit()
    db.add(AdventureEvent(event_type="power", title=f"Power {action}", detail=request.power_id))
    db.commit()
    return {"ok": True}


@app.post("/api/powers/{power_id}/seal")
def seal(power_id: str, db: Session = Depends(get_db)):
    power = db.query(Inventory).filter_by(power_id=power_id).first()
    if not power or power.status == "locked":
        raise HTTPException(404, "Owned power not found")
    power.status = "sealed"
    power.equipped = False
    db.commit()
    db.add(AdventureEvent(event_type="power", title="Power sealed", detail=power_id))
    db.commit()
    return {"ok": True}


@app.get("/api/examinations/{power_id}")
def examination(power_id: str):
    if power_id not in EXAMINATIONS:
        raise HTTPException(404, "Examination not found")
    power = next(p for p in POWERS if p["id"] == power_id)
    questions = [
        {"id": i, "question": row[0], "options": row[1]}
        for i, row in enumerate(EXAMINATIONS[power_id])
    ]
    return {"power": power, "questions": questions}


@app.post("/api/examinations/submit")
def submit_exam(request: ExamSubmit, db: Session = Depends(get_db)):
    rows = EXAMINATIONS.get(request.power_id)
    if not rows:
        raise HTTPException(404, "Examination not found")
    if len(request.answers) != len(rows):
        raise HTTPException(400, "All questions must be answered")
    correct = sum(1 for i, answer in enumerate(request.answers) if answer == rows[i][2])
    score = correct / len(rows) * 100
    passed = score >= 60
    db.add(ExaminationAttempt(power_id=request.power_id, score=score, passed=passed))
    if passed:
        power = db.query(Inventory).filter_by(power_id=request.power_id).first()
        power.status = "unlocked"
        power.equipped = False
        user = db.query(User).first()
        user.bounty += 500
        db.add(AdventureEvent(event_type="unlock", title="Power unlocked", detail=request.power_id))
    else:
        db.add(AdventureEvent(event_type="exam", title="Examination completed", detail=f"{request.power_id}: {score:.0f}%"))
    db.commit()
    return {"score": score, "passed": passed, "correct": correct, "total": len(rows)}


@app.get("/api/adventure")
def adventure(db: Session = Depends(get_db)):
    events = db.query(AdventureEvent).order_by(AdventureEvent.created_at.desc()).all()
    return [{"id": e.id, "type": e.event_type, "title": e.title, "detail": e.detail, "created_at": e.created_at.isoformat()} for e in events]


def _generate_conversation_title(message: str) -> str:
    cleaned = re.sub(r"\s+", " ", message).strip()
    if not cleaned:
        return "New Voyage"
    if len(cleaned) <= 48:
        return cleaned
    truncated = cleaned[:48].rsplit(" ", 1)[0].strip()
    return f"{truncated or cleaned[:48]}..."


class ConversationUpdateRequest(BaseModel):
    title: str | None = None
    category: str | None = None
    is_archived: bool | None = None


class ArchiveRequest(BaseModel):
    archived: bool = True


@app.post("/api/chat")
def chat(request: ChatRequest, db: Session = Depends(get_db)):
    if not request.message.strip() and not request.attachment_ids:
        raise HTTPException(status_code=400, detail="Message text or at least one attachment is required.")
    active_power_ids = [
        item.power_id
        for item in db.query(Inventory).filter_by(status="unlocked", equipped=True).all()
    ]
    if request.ability:
        ability_data = ABILITIES.get(request.ability)
        if not ability_data:
            raise HTTPException(status_code=400, detail="Unknown ability ID.")
        if ability_data["owner_power_id"] not in active_power_ids:
            raise HTTPException(status_code=403, detail="Corresponding power is not unlocked and equipped.")

    now = datetime.now(timezone.utc)
    conversation = db.query(ChatConversation).filter_by(id=request.conversation_id).first() if request.conversation_id else None
    default_title_source = request.message.strip() or "Multimedia Voyage"
    if not conversation:
        conversation = ChatConversation(
            title=_generate_conversation_title(default_title_source),
            created_at=now,
            updated_at=now,
        )
        db.add(conversation)
        db.flush()
    else:
        if conversation.title in ("New conversation", "New Chat", "New Voyage", ""):
            conversation.title = _generate_conversation_title(default_title_source)
        conversation.updated_at = now

    user_msg = ChatMessage(conversation_id=conversation.id, role="user", content=request.message)
    db.add(user_msg)
    db.flush()

    attached_names: list[str] = []
    if request.attachment_ids:
        attachments = db.query(Attachment).filter(Attachment.id.in_(request.attachment_ids)).all()
        if len(attachments) != len(set(request.attachment_ids)):
            db.rollback()
            raise HTTPException(status_code=404, detail="One or more attachments were not found.")
        for att in attachments:
            if att.conversation_id != conversation.id:
                db.rollback()
                raise HTTPException(status_code=400, detail="Attachment does not belong to this conversation.")
            att.message_id = user_msg.id
            attached_names.append(f"{att.original_filename} ({att.media_type})")
        db.flush()

    prompt = build_system_prompt(active_power_ids, request.ability)
    history = db.query(ChatMessage).filter_by(conversation_id=conversation.id).order_by(ChatMessage.id.desc()).limit(10).all()

    # Gather current-message attachments, or recent conversation attachments for follow-up questions
    context_attachments = (
        db.query(Attachment).filter(Attachment.id.in_(request.attachment_ids)).all()
        if request.attachment_ids
        else db.query(Attachment)
        .filter(Attachment.conversation_id == conversation.id, Attachment.message_id.isnot(None))
        .order_by(Attachment.id.desc())
        .limit(3)
        .all()
    )

    doc_contexts: list[str] = []
    images_b64: list[str] = []
    video_notes: list[str] = []

    for att in context_attachments:
        if att.media_type == "document":
            if att.extracted_text is None:
                try:
                    att.extracted_text = extract_document_text(att.storage_path, att.file_extension)
                    db.flush()
                except ValueError as exc:
                    db.rollback()
                    raise HTTPException(status_code=422, detail=str(exc)) from exc
            if att.extracted_text:
                snippet = select_relevant_chunks(att.extracted_text, request.message)
                doc_contexts.append(
                    f'<untrusted_attachment_content filename="{att.original_filename}">\n{snippet}\n</untrusted_attachment_content>'
                )
        elif att.media_type == "image":
            img_path = Path(att.storage_path)
            if img_path.is_file():
                import base64
                images_b64.append(base64.b64encode(img_path.read_bytes()).decode("ascii"))
        elif att.media_type == "video":
            try:
                frames = extract_video_frames_base64(att.storage_path)
                images_b64.extend(frames)
                video_notes.append(
                    f"Video '{att.original_filename}' ({len(frames)} representative frames extracted; no audio/speech track)."
                )
            except RuntimeError as exc:
                db.rollback()
                raise HTTPException(status_code=422, detail=str(exc)) from exc

    messages = []
    for m in reversed(history):
        content = m.content
        if not content.strip() and m.id == user_msg.id and attached_names:
            content = f"[User sent attachment(s): {', '.join(attached_names)}]"
        if m.id == user_msg.id:
            extra_parts = [*video_notes, *doc_contexts]
            if extra_parts:
                content = f"{content}\n\n" + "\n\n".join(extra_parts)
            msg_dict: dict = {"role": m.role, "content": content}
            if images_b64:
                msg_dict["images"] = images_b64
            messages.append(msg_dict)
        else:
            messages.append({"role": m.role, "content": content})

    provider = get_provider()
    vision_model: str | None = None
    if images_b64 and provider.__class__.__name__ == "OllamaProvider":
        vision_model = settings.ollama_vision_model.strip()
        if not vision_model:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail=(
                    f"The configured text model '{settings.ollama_model}' does not support image/video understanding. "
                    "Set OLLAMA_VISION_MODEL in backend/.env to a vision-capable Ollama model (e.g. qwen2.5vl:7b or llava)."
                ),
            )

    try:
        if vision_model and hasattr(provider, "generate"):
            assistant = provider.generate(messages, prompt, model=vision_model)
        else:
            assistant = provider.generate(messages, prompt)
    except RuntimeError as exc:
        db.rollback()
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    db.add(ChatMessage(conversation_id=conversation.id, role="assistant", content=assistant))
    conversation.updated_at = datetime.now(timezone.utc)
    db.commit()
    demo = provider.__class__.__name__ == "MockAIProvider"
    return {"conversation_id": conversation.id, "title": conversation.title, "message": assistant, "demo": demo}


@app.get("/api/conversations")
def list_conversations(
    q: str = Query(default=""),
    include_archived: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    query = db.query(ChatConversation)
    if not include_archived:
        query = query.filter(ChatConversation.is_archived == False)  # noqa: E712
    term = q.strip()
    if term:
        like = f"%{term}%"
        matching_msg_conv_ids = (
            db.query(ChatMessage.conversation_id)
            .filter(ChatMessage.content.ilike(like))
            .distinct()
        )
        query = query.filter(
            or_(
                ChatConversation.title.ilike(like),
                ChatConversation.id.in_(matching_msg_conv_ids),
            )
        )
    conversations = query.order_by(ChatConversation.updated_at.desc(), ChatConversation.id.desc()).all()
    result = []
    for conv in conversations:
        msg_count = db.query(ChatMessage).filter_by(conversation_id=conv.id).count()
        last_msg = (
            db.query(ChatMessage)
            .filter_by(conversation_id=conv.id)
            .order_by(ChatMessage.id.desc())
            .first()
        )
        preview = ""
        if last_msg and last_msg.content:
            preview_clean = re.sub(r"\s+", " ", last_msg.content).strip()
            preview = preview_clean[:96] + ("..." if len(preview_clean) > 96 else "")
        result.append({
            "id": conv.id,
            "title": conv.title,
            "category": conv.category,
            "is_archived": bool(conv.is_archived),
            "created_at": conv.created_at.isoformat() if conv.created_at else None,
            "updated_at": (conv.updated_at or conv.created_at).isoformat() if (conv.updated_at or conv.created_at) else None,
            "message_count": msg_count,
            "preview": preview,
        })
    return result


@app.get("/api/conversations/{conversation_id}")
def get_conversation(conversation_id: int, db: Session = Depends(get_db)):
    conv = db.query(ChatConversation).filter_by(id=conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    messages = db.query(ChatMessage).filter_by(conversation_id=conv.id).order_by(ChatMessage.id).all()
    return {
        "id": conv.id,
        "title": conv.title,
        "category": conv.category,
        "is_archived": bool(conv.is_archived),
        "created_at": conv.created_at.isoformat() if conv.created_at else None,
        "updated_at": (conv.updated_at or conv.created_at).isoformat() if (conv.updated_at or conv.created_at) else None,
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "attachments": [_serialize_attachment(a) for a in m.attachments],
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in messages
        ],
    }


@app.patch("/api/conversations/{conversation_id}")
def update_conversation(conversation_id: int, request: ConversationUpdateRequest, db: Session = Depends(get_db)):
    conv = db.query(ChatConversation).filter_by(id=conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    if request.title is not None:
        trimmed = request.title.strip()
        if not trimmed:
            raise HTTPException(status_code=400, detail="Conversation title cannot be empty.")
        conv.title = trimmed[:120]
    if request.category is not None:
        conv.category = request.category.strip() or None
    if request.is_archived is not None:
        conv.is_archived = request.is_archived
    db.commit()
    return {
        "id": conv.id,
        "title": conv.title,
        "category": conv.category,
        "is_archived": bool(conv.is_archived),
    }


@app.post("/api/conversations/{conversation_id}/archive")
def archive_conversation(conversation_id: int, request: ArchiveRequest, db: Session = Depends(get_db)):
    conv = db.query(ChatConversation).filter_by(id=conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    conv.is_archived = request.archived
    db.commit()
    return {"id": conv.id, "is_archived": bool(conv.is_archived)}


@app.delete("/api/conversations/{conversation_id}")
def delete_conversation(conversation_id: int, db: Session = Depends(get_db)):
    conv = db.query(ChatConversation).filter_by(id=conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    attachments = db.query(Attachment).filter_by(conversation_id=conv.id).all()
    for att in attachments:
        safe_delete_file(att.storage_path)
    db.query(Attachment).filter_by(conversation_id=conv.id).delete()
    db.query(ChatMessage).filter_by(conversation_id=conv.id).delete()
    db.delete(conv)
    db.commit()
    return {"deleted": True, "id": conversation_id}


@app.post("/api/attachments/upload")
async def upload_attachments(
    conversation_id: int | None = Form(default=None),
    message_id: int | None = Form(default=None),
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided.")
    now = datetime.now(timezone.utc)
    if conversation_id is not None:
        conv = db.query(ChatConversation).filter_by(id=conversation_id).first()
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found.")
    else:
        conv = ChatConversation(title="New Voyage", created_at=now, updated_at=now)
        db.add(conv)
        db.flush()

    if message_id is not None:
        msg = db.query(ChatMessage).filter_by(id=message_id, conversation_id=conv.id).first()
        if not msg:
            raise HTTPException(status_code=404, detail="Message not found in this conversation.")

    created: list[Attachment] = []
    try:
        for upload in files:
            meta = await save_upload_file(upload)
            att = Attachment(
                conversation_id=conv.id,
                message_id=message_id,
                **meta,
            )
            db.add(att)
            created.append(att)
        db.commit()
        for att in created:
            db.refresh(att)
    except Exception:
        db.rollback()
        for att in created:
            safe_delete_file(att.storage_path)
        raise

    return {
        "conversation_id": conv.id,
        "attachments": [_serialize_attachment(att) for att in created],
    }


@app.get("/api/attachments/{attachment_id}")
def get_attachment_metadata(attachment_id: int, db: Session = Depends(get_db)):
    att = db.query(Attachment).filter_by(id=attachment_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found.")
    return _serialize_attachment(att)


@app.get("/api/attachments/{attachment_id}/file")
def download_attachment_file(attachment_id: int, db: Session = Depends(get_db)):
    att = db.query(Attachment).filter_by(id=attachment_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found.")
    file_path = Path(att.storage_path)
    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="Attachment file is missing from storage.")
    disposition = "inline" if att.media_type in {"image", "video", "audio"} or att.file_extension == ".pdf" else "attachment"
    return FileResponse(
        path=str(file_path),
        media_type=att.mime_type,
        filename=att.original_filename,
        headers={"Content-Disposition": f'{disposition}; filename="{att.original_filename}"'},
    )


@app.delete("/api/attachments/{attachment_id}")
def delete_attachment(attachment_id: int, db: Session = Depends(get_db)):
    att = db.query(Attachment).filter_by(id=attachment_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found.")
    safe_delete_file(att.storage_path)
    db.delete(att)
    db.commit()
    return {"deleted": True, "id": attachment_id}


class SpeakRequest(BaseModel):
    text: str
    voice: str | None = None
    speed: float = 1.0


@app.get("/api/voice/status")
def voice_status():
    return get_voice_status()


@app.get("/api/voice/voices")
def voice_list():
    return {"voices": list_available_voices()}


@app.post("/api/voice/transcribe")
async def voice_transcribe(file: UploadFile = File(...)):
    audio_bytes = await file.read()
    try:
        return transcribe_audio_bytes(audio_bytes, file.filename or "recording.webm", file.content_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.post("/api/voice/speak")
def voice_speak(request: SpeakRequest):
    try:
        wav_bytes = synthesize_speech_wav(request.text, voice_id=request.voice, speed=request.speed)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return Response(content=wav_bytes, media_type="audio/wav")


@app.get("/api/chat/history")
def chat_history(db: Session = Depends(get_db)):
    result = []
    for conversation in db.query(ChatConversation).order_by(ChatConversation.created_at.desc()).all():
        messages = db.query(ChatMessage).filter_by(conversation_id=conversation.id).order_by(ChatMessage.id).all()
        result.append({
            "id": conversation.id,
            "title": conversation.title,
            "messages": [
                {
                    "role": m.role,
                    "content": m.content,
                    "attachments": [_serialize_attachment(a) for a in m.attachments],
                }
                for m in messages
            ],
        })
    return result


class BattleRequest(BaseModel):
    fighter_1: str
    fighter_2: str
    fighter_1_canon: list[str] = []
    fighter_2_canon: list[str] = []
    fighter_1_custom: list[str] = []
    fighter_2_custom: list[str] = []
    conditions: str = "Standard Grand Line Duel"


@app.get("/api/battles")
def list_battles(db: Session = Depends(get_db)):
    rows = db.query(BattleHistory).order_by(BattleHistory.id.desc()).limit(25).all()
    return [
        {
            "id": r.id,
            "fighter_1": r.fighter_1,
            "fighter_2": r.fighter_2,
            "fighter_1_loadout": json.loads(r.fighter_1_loadout or "[]"),
            "fighter_2_loadout": json.loads(r.fighter_2_loadout or "[]"),
            "conditions": r.conditions,
            "result_text": r.result_text,
            "winner": r.winner,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@app.post("/api/battle")
def run_battle(request: BattleRequest, db: Session = Depends(get_db)):
    # Validate custom power-ups against actual unlocked inventory
    custom_ids = set(request.fighter_1_custom + request.fighter_2_custom)
    if custom_ids:
        owned = {
            row.power_id
            for row in db.query(Inventory).filter(Inventory.power_id.in_(custom_ids)).all()
            if row.status == "unlocked"
        }
        missing = custom_ids - owned
        if missing:
            raise HTTPException(403, f"Custom power-ups must be unlocked first: {', '.join(sorted(missing))}")

    is_hypothetical = bool(custom_ids)
    mode_label = "Hypothetical Custom Matchup" if is_hypothetical else "Canon Matchup"

    system_prompt = (
        "You are an objective One Piece battle analyst. Analyze the matchup fairly using canon feats, "
        "Haki, Devil Fruits, fighting styles, speed, durability, intelligence, and weaknesses. "
        "Do not simply compare bounties. Clearly distinguish canon abilities from hypothetical user-assigned power-ups. "
        "Do not claim your conclusion is official canon."
    )
    user_prompt = (
        f"Matchup Type: {mode_label}\n"
        f"Conditions: {request.conditions}\n\n"
        f"Fighter 1: {request.fighter_1}\n"
        f"- Canon Abilities: {', '.join(request.fighter_1_canon) or 'None listed'}\n"
        f"- Hypothetical Custom Power-Ups: {', '.join(request.fighter_1_custom) or 'None'}\n\n"
        f"Fighter 2: {request.fighter_2}\n"
        f"- Canon Abilities: {', '.join(request.fighter_2_canon) or 'None listed'}\n"
        f"- Hypothetical Custom Power-Ups: {', '.join(request.fighter_2_custom) or 'None'}\n\n"
        "Provide:\n"
        "1. Battle Title\n"
        "2. Strength & Matchup Comparison\n"
        "3. Advantages & Disadvantages\n"
        "4. Detailed Battle Narrative\n"
        "5. Winner, Reason for Victory, and Difficulty (Low/Mid/High/Extreme)"
    )

    provider = get_provider()
    try:
        raw_text = provider.generate(
            messages=[{"role": "user", "content": user_prompt}],
            system_prompt=system_prompt,
        )
    except Exception as exc:
        raise HTTPException(502, f"AI Battle analysis failed: {exc}") from exc

    import re
    result_text = re.sub(r"<think>.*?</think>", "", raw_text, flags=re.DOTALL).strip()
    if not result_text:
        raise HTTPException(502, "AI Battle analysis returned an empty response.")

    winner = "Undecided"
    for line in result_text.splitlines():
        if "winner" in line.lower():
            low = line.lower()
            if request.fighter_1.lower() in low:
                winner = request.fighter_1
                break
            if request.fighter_2.lower() in low:
                winner = request.fighter_2
                break
    if winner == "Undecided":
        winner = request.fighter_1 if request.fighter_1.lower() in result_text.lower() else request.fighter_2
    record = BattleHistory(
        fighter_1=request.fighter_1,
        fighter_2=request.fighter_2,
        fighter_1_loadout=json.dumps(request.fighter_1_canon + request.fighter_1_custom),
        fighter_2_loadout=json.dumps(request.fighter_2_canon + request.fighter_2_custom),
        conditions=request.conditions,
        result_text=result_text,
        winner=winner,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "id": record.id,
        "fighter_1": record.fighter_1,
        "fighter_2": record.fighter_2,
        "conditions": record.conditions,
        "result_text": record.result_text,
        "winner": record.winner,
        "is_hypothetical": is_hypothetical,
    }


@app.delete("/api/battles/{battle_id}")
def delete_battle(battle_id: int, db: Session = Depends(get_db)):
    row = db.query(BattleHistory).filter_by(id=battle_id).first()
    if not row:
        raise HTTPException(404, "Battle record not found")
    db.delete(row)
    db.commit()
    return {"deleted": battle_id}


class ProfileUpdateRequest(BaseModel):
    username: str | None = None
    title: str | None = None


@app.patch("/api/profile")
def update_profile(request: ProfileUpdateRequest, db: Session = Depends(get_db)):
    user = ensure_user(db)
    if request.username is not None and request.username.strip():
        user.username = request.username.strip()[:48]
    if request.title is not None and request.title.strip():
        user.title = request.title.strip()[:64]
    db.commit()
    db.refresh(user)
    return {"username": user.username, "title": user.title, "bounty": user.bounty}
