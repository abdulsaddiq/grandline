from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    ai_provider: str = "mock"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5"
    ollama_vision_model: str = ""
    ai_api_key: str = ""
    database_url: str = "sqlite:///./grand_line.db"
    upload_dir: str = "uploads"
    max_image_size_bytes: int = 10 * 1024 * 1024
    max_video_size_bytes: int = 100 * 1024 * 1024
    max_audio_size_bytes: int = 25 * 1024 * 1024
    max_document_size_bytes: int = 25 * 1024 * 1024
    max_doc_context_chars: int = 8000
    video_frame_interval_sec: int = 3
    video_max_frames: int = 6
    video_max_duration_sec: int = 120
    video_processing_timeout_sec: int = 30
    whisper_model_size: str = "base"
    whisper_device: str = "auto"
    whisper_compute_type: str = "int8"
    piper_bin: str = "piper"
    piper_voice_dir: str = "voices"
    piper_default_voice: str = ""
    voice_max_duration_sec: int = 120

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()

