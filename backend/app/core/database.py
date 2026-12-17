from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import settings


class Base(DeclarativeBase):
    pass


engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False} if settings.database_url.startswith("sqlite") else {},
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def run_safe_migrations():
    """Safely add new columns to existing SQLite tables without data loss."""
    if not settings.database_url.startswith("sqlite"):
        return
    with engine.begin() as conn:
        cols = {
            row[1]
            for row in conn.execute(text("PRAGMA table_info(chat_conversations)")).fetchall()
        }
        if not cols:
            return
        if "category" not in cols:
            conn.execute(text("ALTER TABLE chat_conversations ADD COLUMN category VARCHAR"))
        if "is_archived" not in cols:
            conn.execute(text("ALTER TABLE chat_conversations ADD COLUMN is_archived BOOLEAN DEFAULT 0"))
            conn.execute(text("UPDATE chat_conversations SET is_archived = 0 WHERE is_archived IS NULL"))
        if "updated_at" not in cols:
            conn.execute(text("ALTER TABLE chat_conversations ADD COLUMN updated_at DATETIME"))
            conn.execute(text("UPDATE chat_conversations SET updated_at = created_at WHERE updated_at IS NULL"))

        att_cols = {
            row[1]
            for row in conn.execute(text("PRAGMA table_info(attachments)")).fetchall()
        }
        if att_cols and "extracted_text" not in att_cols:
            conn.execute(text("ALTER TABLE attachments ADD COLUMN extracted_text TEXT"))

