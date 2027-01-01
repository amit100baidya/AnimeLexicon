"""
backend/config.py
=================
Application configuration via pydantic-settings.
"""
import os
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache

_THIS_DIR = os.path.dirname(__file__)
_ENV_FILE = os.path.join(_THIS_DIR, ".env")

_DEFAULT_DEV_SECRET = "dev-secret-key-change-in-production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=_ENV_FILE, env_file_encoding="utf-8", extra="ignore")

    # Supabase
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_key: str = ""

    # JWT
    secret_key: str = _DEFAULT_DEV_SECRET
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 10080  # 7 days

    # GA4
    ga4_measurement_id: str = ""
    ga4_api_secret: str = ""

    # App
    environment: str = "development"
    frontend_url: str = "http://localhost:3000"

    @model_validator(mode="after")
    def validate_production_secret(self) -> "Settings":
        if self.environment.lower() == "production" and (
            not self.secret_key or self.secret_key == _DEFAULT_DEV_SECRET
        ):
            raise ValueError("SECRET_KEY must be set to a strong random value in production.")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
