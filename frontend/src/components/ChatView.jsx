import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Anchor,
  Compass,
  Download,
  FileText,
  Film,
  Image as ImageIcon,
  Mic,
  Music,
  PanelRightClose,
  Paperclip,
  Pause,
  Play,
  Send,
  Shield,
  Sparkles,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { CompassRose, DevilFruitIllustration, HakiIllustration } from "../assets/illustrations";

const API_BASE = "http://localhost:8000";

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function RightPanel({ powers, bounty, setRightOpen, setPage }) {
  const fruit = powers.find(p => p.type === "devil_fruit" && p.equipped);
  const haki = powers.find(p => p.type === "haki" && p.equipped);

  return (
    <aside className="right-panel">
      <div className="panel-heading">
        <span>Captain&apos;s Helm</span>
        <button onClick={() => setRightOpen(false)} aria-label="Close captain's panel">
          <PanelRightClose size={16} />
        </button>
      </div>

      <div className="bounty-mini">
        <small>ACTIVE BOUNTY</small>
        <strong>฿ {Number(bounty || 0).toLocaleString()}</strong>
      </div>

      <div className="loadout-card">
        <small>DEVIL FRUIT</small>
        <div className="power-orb">
          {fruit ? <DevilFruitIllustration id={fruit.id} size={44} /> : <CompassRose size={30} />}
        </div>
        <strong>{fruit?.name || "Unawakened"}</strong>
        <p>{fruit ? `${fruit.category} · Active` : "Visit the Encyclopedia to unlock a fruit"}</p>
      </div>

      <div className="loadout-card compact">
        <small>HAKI DISCIPLINE</small>
        <div className="haki-mini-row">
          {haki ? <HakiIllustration id={haki.id} size={32} /> : <Shield size={20} />}
          <strong>{haki?.name || "No Haki equipped"}</strong>
        </div>
      </div>

      <div className="quick-actions">
        <small>SHIP&apos;S COMPASS</small>
        <button onClick={() => setPage("fruits")}>
          <Compass size={15} /> Devil Fruit Encyclopedia
        </button>
        <button onClick={() => setPage("haki")}>
          <Sparkles size={15} /> Train Haki
        </button>
        <button onClick={() => setPage("profile")}>
          <Anchor size={15} /> Wanted Poster
        </button>
      </div>
    </aside>
  );
}

const WELCOME_MESSAGE = {
  role: "assistant",
  content: "Welcome aboard the Thousand Sunny. The Log Pose is steady—what course shall we chart today?",
};

export default function ChatView({
  powers,
  setPage,
  api,
  activeConversationId,
  onConversationChange,
  embedded = false,
  onLoadingChange,
  externalAbility,
  onAbilityChange,
}) {
  const reduced = useReducedMotion();
  const equipped = powers.filter(p => p.equipped);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState(activeConversationId || null);
  const [loading, setLoading] = useState(false);
  const [internalAbility, setInternalAbility] = useState(null);
  const ability = externalAbility !== undefined ? externalAbility : internalAbility;
  const setAbility = onAbilityChange || setInternalAbility;
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  const [voicePrefs, setVoicePrefs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("grand-line-voice-prefs") || "{}");
      return {
        ttsEnabled: Boolean(saved.ttsEnabled),
        autoPlay: Boolean(saved.autoPlay),
        voice: saved.voice || "",
        speed: Number(saved.speed) || 1.0,
      };
    } catch {
      return { ttsEnabled: false, autoPlay: false, voice: "", speed: 1.0 };
    }
  });
  const [voices, setVoices] = useState([]);
  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const mediaRecorderRef = useRef(null);
  const recordChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const audioPlayerRef = useRef(null);
  const fileInputRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("grand-line-voice-prefs", JSON.stringify(voicePrefs));
  }, [voicePrefs]);

  useEffect(() => {
    api("/voice/voices")
      .then(data => setVoices(data.voices || []))
      .catch(() => {});
  }, [api]);

  const stopPlayback = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    setSpeakingIndex(null);
    setIsPaused(false);
  };

  const speakMessage = async (text, index) => {
    if (!text?.trim()) return;
    if (speakingIndex === index && audioPlayerRef.current) {
      if (isPaused) {
        audioPlayerRef.current.play();
        setIsPaused(false);
      } else {
        audioPlayerRef.current.pause();
        setIsPaused(true);
      }
      return;
    }
    stopPlayback();
    setSpeakingIndex(index);
    try {
      const res = await fetch(`${API_BASE}/api/voice/speak`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          voice: voicePrefs.voice || null,
          speed: voicePrefs.speed,
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        let detail = "Speech generation failed.";
        try {
          detail = JSON.parse(errText)?.detail || detail;
        } catch {
          // keep default
        }
        throw new Error(detail);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioPlayerRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setSpeakingIndex(null);
        setIsPaused(false);
      };
      await audio.play();
    } catch (err) {
      setUploadError(err.message || "Could not play voice response.");
      setSpeakingIndex(null);
    }
  };

  const startRecording = async () => {
    setUploadError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setUploadError("Microphone recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordChunksRef.current = [];
      recorder.ondataavailable = e => {
        if (e.data.size > 0) recordChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(recordChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size === 0) {
          setUploadError("Recording was empty.");
          return;
        }
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => setRecordSeconds(s => s + 1), 1000);
    } catch (err) {
      setUploadError(err.name === "NotAllowedError" ? "Microphone permission denied." : "Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const cancelRecording = () => {
    stopRecording();
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl("");
    setRecordSeconds(0);
  };

  const transcribeRecording = async () => {
    if (!recordedBlob || transcribing) return;
    setTranscribing(true);
    setUploadError("");
    try {
      const formData = new FormData();
      formData.append("file", recordedBlob, "recording.webm");
      const res = await fetch(`${API_BASE}/api/voice/transcribe`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const errText = await res.text();
        let detail = "Transcription failed.";
        try {
          detail = JSON.parse(errText)?.detail || detail;
        } catch {
          // keep default
        }
        throw new Error(detail);
      }
      const data = await res.json();
      if (data.text) {
        setInput(old => (old ? `${old} ${data.text}` : data.text));
      }
      cancelRecording();
    } catch (err) {
      setUploadError(err.message || "Transcription failed.");
    } finally {
      setTranscribing(false);
    }
  };
  useEffect(() => {
    if (!activeConversationId) return;
    let cancelled = false;
    api(`/conversations/${activeConversationId}`)
      .then(data => {
        if (cancelled) return;
        setConversationId(data.id);
        setMessages(data.messages?.length ? data.messages : [WELCOME_MESSAGE]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeConversationId, api]);

  const fruit = equipped.find(p => p.type === "devil_fruit");
  const haki = equipped.find(p => p.type === "haki");

  const abilities = useMemo(() => {
    if (!fruit && !haki) return [];
    const items = [];
    if (fruit?.id === "gomu") items.push(["rubber-creativity", "Rubber Creativity"]);
    if (fruit?.id === "mera") items.push(["flame-drive", "Flame Drive"]);
    if (fruit?.id === "ope") items.push(["room", "ROOM"]);
    if (haki?.id === "observation") items.push(["future-sight", "Future Sight"], ["presence-detection", "Presence Detection"]);
    if (haki?.id === "armament") items.push(["hardening", "Hardening"], ["internal-destruction", "Internal Destruction"]);
    return items;
  }, [fruit, haki]);

  const activeAbilityLabel = useMemo(
    () => abilities.find(([id]) => id === ability)?.[1] || ability,
    [abilities, ability]
  );

  useEffect(() => {
    onLoadingChange?.(loading);
  }, [loading, onLoadingChange]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }, [messages, loading, reduced]);

  const triggerFilePicker = (accept) => {
    setAttachMenuOpen(false);
    setUploadError("");
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileSelected = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setUploadError("");
    try {
      const formData = new FormData();
      if (conversationId) formData.append("conversation_id", String(conversationId));
      for (const file of files) {
        formData.append("files", file);
      }
      const res = await fetch(`${API_BASE}/api/attachments/upload`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const errText = await res.text();
        let detail = "Upload failed.";
        try {
          detail = JSON.parse(errText)?.detail || detail;
        } catch {
          // keep default
        }
        throw new Error(detail);
      }
      const data = await res.json();
      if (data.conversation_id && !conversationId) {
        setConversationId(data.conversation_id);
        onConversationChange?.(data.conversation_id);
      }
      setPendingAttachments(old => [...old, ...(data.attachments || [])]);
    } catch (err) {
      setUploadError(err.message || "Failed to upload attachment.");
    } finally {
      setUploading(false);
    }
  };

  const removePendingAttachment = async (attId) => {
    setPendingAttachments(old => old.filter(a => a.id !== attId));
    try {
      await api(`/attachments/${attId}`, { method: "DELETE" });
    } catch {
      // ignore if already removed
    }
  };

  const send = async () => {
    const text = input.trim();
    if ((!text && pendingAttachments.length === 0) || loading || uploading) return;
    const sentAttachments = [...pendingAttachments];
    setMessages(old => [...old, { role: "user", content: text, attachments: sentAttachments }]);
    setInput("");
    setPendingAttachments([]);
    setLoading(true);
    try {
      const result = await api("/chat", {
        method: "POST",
        body: JSON.stringify({
          message: text,
          conversation_id: conversationId,
          power_ids: equipped.map(p => p.id),
          ability,
          attachment_ids: sentAttachments.map(a => a.id),
        }),
      });
      setConversationId(result.conversation_id);
      onConversationChange?.(result.conversation_id);
      setMessages(old => [...old, { role: "assistant", content: result.message }]);
    } catch (err) {
      let detail = "Den Den Mushi signal lost. Confirm the FastAPI backend is running.";
      try {
        const parsed = JSON.parse(err.message);
        if (parsed?.detail) detail = parsed.detail;
      } catch {
        // keep default message
      }
      setMessages(old => [...old, { role: "assistant", content: detail }]);
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

  const startNewVoyage = () => {
    setConversationId(null);
    setMessages([{ role: "assistant", content: "A fresh Log Pose route is open. Where shall we sail?" }]);
  };

  const Wrapper = embedded ? "div" : "main";

  return (
    <Wrapper className={`chat-page ${embedded ? "chat-page-embedded" : ""}`}>
      {!embedded && (
        <header className="chat-header">
          <div className="chat-header-meta">
            <div className="ship-badge">
              <CompassRose size={18} />
              <span>GRAND LINE · QUARTERDECK</span>
            </div>
            <strong>
              {fruit?.name || "Unawakened"} <span>+</span> {haki?.name || "No Haki"}
            </strong>
          </div>
          <button className="clear-chat-btn" onClick={startNewVoyage}>
            New Voyage
          </button>
        </header>
      )}

      <div className="messages">
        {messages.map((message, index) => (
          <motion.div
            key={index}
            className={`message ${message.role}`}
            initial={reduced ? false : { y: 10, opacity: 0, scale: fruit?.id === "gomu" ? 0.96 : 1 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={
              fruit?.id === "gomu" && !reduced
                ? { type: "spring", stiffness: 360, damping: 20 }
                : { duration: 0.22 }
            }
          >
            {message.role === "assistant" && (
              <div className="assistant-avatar" title="Ship Navigator AI">
                <Anchor size={15} />
              </div>
            )}
            <div className="bubble">
              {message.content && <div className="bubble-text">{message.content}</div>}
              {message.role === "assistant" && message.content && (
                <div className="msg-voice-controls">
                  <button
                    type="button"
                    onClick={() => speakMessage(message.content, index)}
                    title={speakingIndex === index && !isPaused ? "Pause speech" : "Listen"}
                    aria-label="Play or pause response"
                  >
                    {speakingIndex === index && !isPaused ? <Pause size={13} /> : <Play size={13} />}
                    <span>{speakingIndex === index && !isPaused ? "Pause" : "Listen"}</span>
                  </button>
                  {speakingIndex === index && (
                    <button type="button" onClick={stopPlayback} title="Stop speech" aria-label="Stop speech">
                      <Square size={12} />
                    </button>
                  )}
                </div>
              )}
              {message.attachments?.length > 0 && (
                <div className="message-attachments">
                  {message.attachments.map(att => (
                    <div key={att.id} className={`msg-att msg-att-${att.media_type}`}>
                      {att.media_type === "image" ? (
                        <a href={`${API_BASE}${att.url}`} target="_blank" rel="noreferrer">
                          <img src={`${API_BASE}${att.url}`} alt={att.original_filename} />
                        </a>
                      ) : att.media_type === "video" ? (
                        <video controls preload="metadata" src={`${API_BASE}${att.url}`} />
                      ) : att.media_type === "audio" ? (
                        <audio controls preload="metadata" src={`${API_BASE}${att.url}`} />
                      ) : (
                        <a
                          className="doc-att-card"
                          href={`${API_BASE}${att.url}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FileText size={16} />
                          <span>{att.original_filename}</span>
                          <small>{formatFileSize(att.file_size)}</small>
                          <Download size={14} />
                        </a>
                      )}
                      {att.media_type !== "document" && (
                        <div className="att-caption">
                          <span>{att.original_filename}</span>
                          <small>{formatFileSize(att.file_size)}</small>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        ))}
        {loading && (
          <div className="message assistant">
            <div className="assistant-avatar">
              <Anchor size={15} />
            </div>
            <div className="bubble loading-dots">
              <i />
              <i />
              <i />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {ability && (
        <div className="active-ability">
          <span>Technique active:</span>
          <b>{activeAbilityLabel}</b>
          <button onClick={() => setAbility(null)} aria-label="Clear active technique">
            <X size={14} />
          </button>
        </div>
      )}

      {abilities.length > 0 && (
        <div className="ability-row">
          {abilities.map(([id, label]) => (
            <button key={id} className={ability === id ? "selected" : ""} onClick={() => setAbility(ability === id ? null : id)}>
              {label}
            </button>
          ))}
        </div>
      )}

      {uploadError && (
        <div className="composer-notice error">
          <span>{uploadError}</span>
          <button onClick={() => setUploadError("")} aria-label="Dismiss error">
            <X size={14} />
          </button>
        </div>
      )}

      {recordedUrl && !recording && (
        <div className="voice-preview-bar">
          <audio controls src={recordedUrl} />
          <button type="button" className="btn-transcribe" onClick={transcribeRecording} disabled={transcribing}>
            {transcribing ? "Transcribing..." : "Transcribe to Text"}
          </button>
          <button type="button" onClick={cancelRecording} aria-label="Discard recording">
            <X size={14} />
          </button>
        </div>
      )}

      {recording && (
        <div className="voice-recording-bar">
          <span className="rec-dot" />
          <span>Listening via Den Den Mushi... {recordSeconds}s</span>
          <button type="button" onClick={stopRecording}>Stop</button>
          <button type="button" onClick={cancelRecording}>Cancel</button>
        </div>
      )}

      {voiceSettingsOpen && (
        <div className="voice-prefs-panel">
          <label>
            <input
              type="checkbox"
              checked={voicePrefs.ttsEnabled}
              onChange={e => setVoicePrefs(p => ({ ...p, ttsEnabled: e.target.checked }))}
            />
            <span>Enable spoken responses</span>
          </label>
          <label>
            <input
              type="checkbox"
              checked={voicePrefs.autoPlay}
              onChange={e => setVoicePrefs(p => ({ ...p, autoPlay: e.target.checked }))}
            />
            <span>Auto-play new responses</span>
          </label>
          <label>
            <span>Voice:</span>
            <select
              value={voicePrefs.voice}
              onChange={e => setVoicePrefs(p => ({ ...p, voice: e.target.value }))}
            >
              <option value="">Default</option>
              {voices.map(v => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Speed: {voicePrefs.speed.toFixed(1)}x</span>
            <input
              type="range"
              min="0.7"
              max="1.5"
              step="0.1"
              value={voicePrefs.speed}
              onChange={e => setVoicePrefs(p => ({ ...p, speed: Number(e.target.value) }))}
            />
          </label>
        </div>
      )}

      {pendingAttachments.length > 0 && (
        <div className="pending-attachments">
          {pendingAttachments.map(att => (
            <div key={att.id} className="pending-att-item">
              {att.media_type === "image" ? (
                <img src={`${API_BASE}${att.url}`} alt={att.original_filename} className="pending-thumb" />
              ) : (
                <div className="pending-icon">
                  {att.media_type === "video" ? (
                    <Film size={16} />
                  ) : att.media_type === "audio" ? (
                    <Music size={16} />
                  ) : (
                    <FileText size={16} />
                  )}
                </div>
              )}
              <div className="pending-meta">
                <span title={att.original_filename}>{att.original_filename}</span>
                <small>{att.media_type} · {formatFileSize(att.file_size)}</small>
              </div>
              <button
                className="pending-remove"
                onClick={() => removePendingAttachment(att.id)}
                aria-label={`Remove ${att.original_filename}`}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: "none" }}
        onChange={handleFileSelected}
      />

      <div className="chat-composer">
        <div className="attach-wrap">
          <button
            type="button"
            className="composer-icon-btn"
            onClick={() => setAttachMenuOpen(o => !o)}
            disabled={uploading}
            title="Attach media or document"
            aria-label="Attach file"
          >
            <Paperclip size={17} />
          </button>
          {attachMenuOpen && (
            <div className="attach-menu" role="menu">
              <button type="button" onClick={() => triggerFilePicker(".jpg,.jpeg,.png,.webp")}>
                <ImageIcon size={15} /> Image
              </button>
              <button type="button" onClick={() => triggerFilePicker(".mp4,.webm,.mov")}>
                <Film size={15} /> Video
              </button>
              <button type="button" onClick={() => triggerFilePicker(".mp3,.wav,.m4a,.ogg,.webm")}>
                <Music size={15} /> Audio
              </button>
              <button type="button" onClick={() => triggerFilePicker(".pdf,.txt,.docx,.csv,.xlsx")}>
                <FileText size={15} /> Document
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          className={`composer-icon-btn ${recording ? "recording" : ""}`}
          onClick={recording ? stopRecording : startRecording}
          title={recording ? "Stop recording" : "Record voice (Den Den Mushi)"}
          aria-label={recording ? "Stop recording" : "Start voice recording"}
        >
          <Mic size={17} />
        </button>
        <button
          type="button"
          className="composer-icon-btn"
          onClick={() => setVoiceSettingsOpen(o => !o)}
          title="Voice preferences"
          aria-label="Voice preferences"
        >
          <Volume2 size={17} />
        </button>
        <textarea
          rows={1}
          value={input}
          onChange={event => setInput(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={uploading ? "Uploading attachment..." : "Transmit via Den Den Mushi..."}
        />
        <button
          className="send"
          onClick={send}
          disabled={(!input.trim() && pendingAttachments.length === 0) || loading || uploading}
          aria-label="Send message"
        >
          <Send size={17} />
        </button>
      </div>

      <div className="chat-foot">
        <span>Den Den Mushi relay · Verify critical navigation charts.</span>
        <button onClick={() => setPage("fruits")}>Devil Fruit Encyclopedia</button>
      </div>
    </Wrapper>
  );
}
