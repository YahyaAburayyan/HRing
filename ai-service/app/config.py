from dotenv import load_dotenv
import os

load_dotenv()


class Settings:
    ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "mock-key-for-development")
    APP_ENV: str = os.getenv("APP_ENV", "development")
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "info")

    @property
    def is_mock(self) -> bool:
        return self.ANTHROPIC_API_KEY == "mock-key-for-development"


settings = Settings()
