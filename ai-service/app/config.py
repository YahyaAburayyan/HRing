from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:54322/postgres"
    SUPABASE_URL: str = "http://localhost:54321"
    SUPABASE_JWT_SECRET: str = "super-secret-jwt-token-with-at-least-32-characters-long"
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    ANTHROPIC_API_KEY: str = "mock-key-for-development"
    OPENAI_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    R2_ENDPOINT_URL: str = "http://minio:9000"
    R2_PUBLIC_URL: str = "http://localhost:9000"
    R2_ACCESS_KEY_ID: str = "minioadmin"
    R2_SECRET_ACCESS_KEY: str = "minioadmin"
    R2_BUCKET: str = "hring"
    # S3 region. "auto" works for R2/MinIO; Supabase Storage needs the project's
    # real region (e.g. "ap-southeast-2").
    R2_REGION: str = "auto"
    FRONTEND_URL: str = "http://localhost:5173"

    # Fallback JWKS JSON string — used when the container can't reach Supabase's
    # JWKS endpoint (e.g. Docker DNS failure). Fetch fresh keys with:
    #   curl https://<project>.supabase.co/auth/v1/.well-known/jwks.json
    SUPABASE_JWKS_JSON: str = ""

    # Email (Gmail SMTP). Leave SMTP_USER / SMTP_PASSWORD empty to disable email
    # sending — the app then logs-and-skips instead of erroring.
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""        # Gmail App Password (not your account password)
    SMTP_FROM: str = ""            # defaults to SMTP_USER when empty
    SMTP_FROM_NAME: str = "HRing"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
