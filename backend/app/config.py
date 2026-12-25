

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    GROQ_API_KEY: str

    APP_NAME: str = "VoxAI"
    APP_VERSION: str = "1.0.0"
    FRONTEND_URL: str = "http://localhost:3000"

    # Whisper STT configuration
    WHISPER_MODEL: str = "small"
    WHISPER_DEVICE: str = "cpu"
    WHISPER_COMPUTE_TYPE: str = "int8"

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()