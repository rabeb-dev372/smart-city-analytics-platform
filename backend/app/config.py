from pathlib import Path
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    database_url: str
    app_env: str = "dev"
    app_timezone: str = "Africa/Tunis"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8501,http://127.0.0.1:8501"
    db_pool_min_size: int = 1
    db_pool_max_size: int = 10
    db_pool_timeout: float = 10.0
    report_dir: str = "reports"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def report_path(self) -> Path:
        p = Path(self.report_dir)
        return p if p.is_absolute() else BACKEND_DIR / p

    @model_validator(mode="after")
    def _validate_pool_sizes(self) -> "Settings":
        if self.db_pool_max_size < self.db_pool_min_size:
            self.db_pool_max_size = self.db_pool_min_size
        return self



settings = Settings()
