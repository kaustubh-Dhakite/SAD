import os
from datetime import timedelta
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

BASE_DIR = os.path.abspath(os.path.dirname(os.path.dirname(__file__)))

class Config:
    BASE_DIR = BASE_DIR
    SECRET_KEY = os.getenv("SECRET_KEY", "streetfix_secret_key_prod_2026_hyperlocal")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "streetfix_jwt_secret_key_2026_hyperlocal")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=7)
    
    # MongoDB settings
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/streetfix")
    DB_NAME = os.getenv("DB_NAME", "streetfix")
    
    # Upload settings
    UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
    ISSUES_UPLOAD_FOLDER = os.path.join(UPLOAD_FOLDER, "issues")
    RESOLUTIONS_UPLOAD_FOLDER = os.path.join(UPLOAD_FOLDER, "resolutions")
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", 10 * 1024 * 1024)) # 10MB
    ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}
    
    # Platform defaults
    DEFAULT_DUPLICATE_RADIUS_METERS = int(os.getenv("DEFAULT_DUPLICATE_RADIUS_METERS", 50))
    DEFAULT_CONFIRMATION_THRESHOLD = int(os.getenv("DEFAULT_CONFIRMATION_THRESHOLD", 10))
    DEFAULT_NEARBY_RADIUS_METERS = int(os.getenv("DEFAULT_NEARBY_RADIUS_METERS", 5000))
    
    # SMTP
    SMTP_ENABLED = os.getenv("SMTP_ENABLED", "false").lower() == "true"
    SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT = int(os.getenv("SMTP_PORT", 587))
    SMTP_USER = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
    SMTP_FROM = os.getenv("SMTP_FROM", "no-reply@streetfix.gov")
