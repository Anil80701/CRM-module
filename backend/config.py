import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./crm.db"
    GROQ_API_KEY: str = ""
    JWT_SECRET: str = "ai_first_crm_super_secure_secret_key_2026_hcp_module"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 hours for representatives' workday

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
