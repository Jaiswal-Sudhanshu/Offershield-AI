import os

class Settings:
    PROJECT_NAME: str = "OfferShield AI"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "offershield-hackathon-super-secret-key-300min-secure")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./offershield.db")
    UPLOAD_DIR: str = os.path.join(os.getcwd(), "uploads")
    EVIDENCE_DIR: str = os.path.join(os.getcwd(), "uploads", "evidence")

settings = Settings()

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.EVIDENCE_DIR, exist_ok=True)

