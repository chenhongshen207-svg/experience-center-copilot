from pydantic_settings import BaseSettings
from functools import lru_cache
import os


class Settings(BaseSettings):
    database_url: str = "sqlite+aiosqlite:///./data/copilot.db"
    secret_key: str = "dev-secret-change-in-prod-abc123xyz"
    access_token_expire_minutes: int = 480
    algorithm: str = "HS256"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o"
    anthropic_api_key: str = ""
    ai_provider: str = "openai"
    cors_origins: str = "http://localhost:3000"

    class Config:
        env_file = ".env"
        env_prefix = ""

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        # Allow environment variable overrides
        if os.getenv("DATABASE_URL"):
            self.database_url = os.getenv("DATABASE_URL")
        if os.getenv("CORS_ORIGINS"):
            self.cors_origins = os.getenv("CORS_ORIGINS")


@lru_cache()
def get_settings() -> Settings:
    return Settings()
