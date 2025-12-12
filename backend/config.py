import os
from datetime import timedelta
from dotenv import load_dotenv

# Load variables from .env
load_dotenv()

class Config:
    # Flask secrets
    SECRET_KEY = os.environ.get("SECRET_KEY", "your-secret-key-here")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "jwt-secret-key-here")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)  # 24 hours

    # Database configuration
    SQLALCHEMY_DATABASE_URI = (
        os.environ.get("DATABASE_URL")
        or "mysql+pymysql://root:devansh04@localhost:3306/resume_builder"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # CORS configuration
    CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",")
