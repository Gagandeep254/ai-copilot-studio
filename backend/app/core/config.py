import logging
import secrets

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

log = logging.getLogger(__name__)
PLACEHOLDER_SECRETS = {"", "change_me", "change_this_to_a_long_random_string"}


class Settings(BaseSettings):
    llm_provider: str = "ollama"
    ollama_base_url: str = "http://localhost:11434/v1"
    ollama_model: str = "qwen2.5:1.5b"
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    llm_timeout: int = 300
    llm_max_tokens: int = 2048

    mongo_uri: str = "mongodb://localhost:27017"
    mongo_db: str = "ai_copilot_studio"
    chroma_path: str = "chroma_data"

    jwt_secret: str = "change_me"
    jwt_expire_minutes: int = 1440
    frontend_origin: str = "http://localhost:5173"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @model_validator(mode="after")
    def _safe_jwt_secret(self) -> "Settings":
        # A known or short secret would let anyone forge a login token for any user.
        if self.jwt_secret in PLACEHOLDER_SECRETS or len(self.jwt_secret) < 32:
            log.warning("JWT_SECRET is missing or too short; using a random secret for this "
                        "run (logins end when the server restarts). Set JWT_SECRET in .env.")
            self.jwt_secret = secrets.token_urlsafe(48)
        return self

    @property
    def default_model(self) -> str:
        return self.groq_model if self.llm_provider == "groq" else self.ollama_model


settings = Settings()
