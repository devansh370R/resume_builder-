"""
Complete Flask auth service with role-based authentication and enhanced security.
Supports admin login, user status checking, and role-based access control.
"""

import os
import re
import logging
import uuid
import time
from datetime import datetime, timedelta
from pathlib import Path

from flask import (
    Blueprint,
    request,
    jsonify,
    send_from_directory,
    after_this_request,
)
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    jwt_required,
    get_jwt_identity,
    decode_token,
)
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.exceptions import NotFound

from db import db
from models import User, Resume

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

auth_bp = Blueprint("auth_bp", __name__)

# ------------------------------------------------------------------
# Uploads configuration
# ------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
DEFAULT_UPLOADS_DIR = BASE_DIR / "src" / "assets" / "avatars"
UPLOADS_DIR = Path(os.environ.get("UPLOADS_DIR", DEFAULT_UPLOADS_DIR))
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}

def allowed_file(filename: str) -> bool:
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )

def build_avatar_url(filename: str | None) -> str | None:
    if not filename:
        return None
    base = request.host_url.rstrip("/")
    return f"{base}/api/auth/uploads/{filename}?v={int(time.time())}"

# ------------------------------------------------------------------
# Verify token
# ------------------------------------------------------------------
@auth_bp.get("/verify")
@jwt_required()
def verify_token():
    """Verify if the current token is valid"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(int(user_id)) if user_id else None
        
        if not user:
            return jsonify({"status": "invalid", "error": "user_not_found"}), 401
        
        # Check if user is blocked or inactive
        user_status = getattr(user, 'status', 'active')
        if user_status == 'blocked':
            return jsonify({"status": "invalid", "error": "user_blocked"}), 403
        elif user_status == 'inactive':
            return jsonify({"status": "invalid", "error": "user_inactive"}), 403
        
        return jsonify({"status": "valid"}), 200
    except Exception as e:
        logger.error(f"Token verification failed: {e}")
        return jsonify({"status": "invalid", "error": "token_invalid"}), 401

# ------------------------------------------------------------------
# Register
# ------------------------------------------------------------------
@auth_bp.post("/register")
def register():
    try:
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        password = data.get("password", "")
        username = data.get("username", "").strip()

        if not email or not password:
            return jsonify({"error": "email and password required"}), 400
        
        if User.query.filter_by(email=email).first():
            return jsonify({"error": "email already registered"}), 409

        # Use provided username or derive from email
        if not username:
            username = email.split("@")[0]
        
        # Check if username is taken
        if User.query.filter_by(username=username).first():
            # Generate unique username
            base_username = username
            counter = 1
            while User.query.filter_by(username=f"{base_username}{counter}").first():
                counter += 1
            username = f"{base_username}{counter}"

        user = User(
            username=username, 
            email=email, 
            avatar="avtar.jpg"
        )
        
        # Set default role and status
        if hasattr(user, 'role'):
            user.role = 'user'
        if hasattr(user, 'status'):
            user.status = 'active'
            
        user.password_hash = generate_password_hash(
            password, method="pbkdf2:sha256"
        )
        db.session.add(user)
        db.session.commit()

        access = create_access_token(
            identity=str(user.id), expires_delta=timedelta(hours=24)
        )
        refresh = create_refresh_token(identity=str(user.id))

        logger.info(f"User registered successfully: {email}")

        return (
            jsonify(
                {
                    "message": "registered",
                    "access_token": access,
                    "refresh_token": refresh,
                    "user": {
                        "id": user.id,
                        "username": user.username,
                        "email": user.email,
                        "role": getattr(user, 'role', 'user'),
                        "status": getattr(user, 'status', 'active'),
                        "is_admin": getattr(user, 'role', 'user') == 'admin',
                        "avatar": build_avatar_url(user.avatar),
                    },
                }
            ),
            201,
        )
    except Exception as e:
        db.session.rollback()
        logger.exception(f"Register failed: {e}")
        return jsonify({"error": "internal_server_error"}), 500

# ------------------------------------------------------------------
# 🚀 ENHANCED LOGIN WITH ROLE-BASED AUTHENTICATION
# ------------------------------------------------------------------
@auth_bp.post("/login")
def login():
    """Enhanced login with role-based authentication and status checking"""
    try:
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        password = data.get("password", "")

        if not email or not password:
            return jsonify({"error": "email and password required"}), 400

        logger.info(f"Login attempt for: {email}")

        # Find user by email
        user = User.query.filter_by(email=email).first()
        if not user:
            logger.warning(f"Login failed - User not found: {email}")
            return jsonify({"error": "invalid credentials"}), 401

        # Check password
        if not check_password_hash(user.password_hash, password):
            logger.warning(f"Login failed - Invalid password: {email}")
            return jsonify({"error": "invalid credentials"}), 401

        # 🚀 CHECK USER STATUS
        user_status = getattr(user, 'status', 'active')
        if user_status == 'blocked':
            logger.warning(f"Login failed - User blocked: {email}")
            return jsonify({
                "error": "user_blocked",
                "message": "Your account has been blocked. Please contact support."
            }), 403
        elif user_status == 'inactive':
            logger.warning(f"Login failed - User inactive: {email}")
            return jsonify({
                "error": "user_inactive", 
                "message": "Your account is inactive. Please contact support."
            }), 403

        # Update last login timestamp
        if hasattr(user, 'last_login'):
            user.last_login = datetime.utcnow()
            try:
                db.session.commit()
            except Exception as e:
                logger.warning(f"Failed to update last login for {email}: {e}")

        # Create JWT tokens
        access = create_access_token(
            identity=str(user.id), expires_delta=timedelta(hours=24)
        )
        refresh = create_refresh_token(identity=str(user.id))

        user_role = getattr(user, 'role', 'user')
        is_admin = user_role == 'admin'

        logger.info(f"Login successful for: {email} (Role: {user_role}, Admin: {is_admin})")

        return (
            jsonify(
                {
                    "message": "logged in",
                    "access_token": access,
                    "refresh_token": refresh,
                    "user": {
                        "id": user.id,
                        "username": user.username,
                        "email": user.email,
                        "role": user_role,
                        "status": user_status,
                        "is_admin": is_admin,
                        "blocked_at": getattr(user, 'blocked_at', None),
                        "blocked_reason": getattr(user, 'blocked_reason', None),
                        "last_login": getattr(user, 'last_login', None),
                        "avatar": build_avatar_url(user.avatar),
                    },
                }
            ),
            200,
        )
    except Exception as e:
        logger.exception(f"Login failed: {e}")
        return jsonify({"error": "internal_server_error"}), 500

# ------------------------------------------------------------------
# 🚀 ADMIN LOGIN (Special endpoint for hardcoded admin)
# ------------------------------------------------------------------
@auth_bp.post("/admin-login")
def admin_login():
    """Special admin login endpoint for hardcoded admin user"""
    try:
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        password = data.get("password", "")

        logger.info(f"Admin login attempt for: {email}")

        # Check if it's the special admin login
        if email == 'admin@123.com' and password == 'admin':
            # Create a special admin session
            access = create_access_token(
                identity='admin_user', expires_delta=timedelta(hours=24)
            )
            refresh = create_refresh_token(identity='admin_user')

            logger.info("Hardcoded admin login successful")

            return jsonify({
                "success": True,
                "message": "Admin logged in successfully",
                "access_token": access,
                "refresh_token": refresh,
                "user": {
                    "id": 0,
                    "username": "Admin",
                    "email": "admin@123.com",
                    "role": "admin",
                    "status": "active",
                    "is_admin": True,
                    "avatar": None
                }
            }), 200
        else:
            logger.warning(f"Invalid admin login attempt: {email}")
            return jsonify({
                "success": False,
                "message": "Invalid admin credentials"
            }), 401

    except Exception as e:
        logger.exception(f"Admin login failed: {e}")
        return jsonify({
            "success": False,
            "message": "Admin login failed"
        }), 500

# ------------------------------------------------------------------
# Refresh token
# ------------------------------------------------------------------
@auth_bp.post("/refresh")
def refresh():
    try:
        token = None
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ", 1)[1]
        if not token:
            token = (request.get_json(silent=True) or {}).get("refresh_token")
        if not token:
            return jsonify({"error": "missing_refresh_token"}), 401

        decoded = decode_token(token)
        if decoded.get("type") != "refresh":
            return jsonify({"error": "token_is_not_refresh"}), 401

        identity = decoded.get("sub") or decoded.get("identity")
        if not identity:
            return jsonify({"error": "invalid_refresh_token"}), 401

        # Check if user still exists and is active (skip for admin_user)
        if identity != 'admin_user':
            user = User.query.get(int(identity))
            if not user:
                return jsonify({"error": "user_not_found"}), 401
            
            user_status = getattr(user, 'status', 'active')
            if user_status in ['blocked', 'inactive']:
                return jsonify({"error": "user_not_active"}), 403

        new_access = create_access_token(
            identity=str(identity), expires_delta=timedelta(hours=24)
        )
        return jsonify({"access_token": new_access}), 200
    except Exception as e:
        logger.exception(f"Refresh token failed: {e}")
        return jsonify({"error": "invalid_refresh_token"}), 401

# ------------------------------------------------------------------
# 🚀 ENHANCED GET USER INFO WITH ROLE DATA
# ------------------------------------------------------------------
@auth_bp.get("/user")
@jwt_required()
def get_user():
    """Get current user information with role and status data"""
    try:
        identity = get_jwt_identity()
        
        # Handle special admin user
        if identity == 'admin_user':
            return jsonify({
                "user": {
                    "id": 0,
                    "username": "Admin",
                    "email": "admin@123.com",
                    "role": "admin",
                    "status": "active",
                    "is_admin": True,
                    "avatar": None
                }
            }), 200

        uid = int(identity)
        user = User.query.get(uid)
        if not user:
            return jsonify({"error": "User not found"}), 404

        user_role = getattr(user, 'role', 'user')
        user_status = getattr(user, 'status', 'active')

        return (
            jsonify(
                {
                    "user": {
                        "id": user.id,
                        "username": user.username,
                        "email": user.email,
                        "role": user_role,
                        "status": user_status,
                        "is_admin": user_role == 'admin',
                        "blocked_at": getattr(user, 'blocked_at', None),
                        "blocked_reason": getattr(user, 'blocked_reason', None),
                        "last_login": getattr(user, 'last_login', None),
                        "avatar": build_avatar_url(user.avatar),
                    }
                }
            ),
            200,
        )
    except Exception as e:
        logger.exception(f"Get user failed: {e}")
        return jsonify({"error": "Failed to fetch user data"}), 500

# ------------------------------------------------------------------
# Update username
# ------------------------------------------------------------------
@auth_bp.put("/update-username")
@jwt_required()
def update_username():
    try:
        data = request.get_json(silent=True) or {}
        new_username = (data.get("username") or "").strip()
        if not new_username:
            return jsonify({"error": "Username is required"}), 400

        identity = get_jwt_identity()
        if identity == 'admin_user':
            return jsonify({"error": "Cannot update admin username"}), 400

        uid = int(identity)
        user = User.query.get(uid)
        if not user:
            return jsonify({"error": "User not found"}), 404

        conflict = User.query.filter(
            User.username.ilike(new_username), User.id != uid
        ).first()
        if conflict:
            return jsonify({"error": "Username already taken"}), 409

        user.username = new_username
        db.session.commit()

        return (
            jsonify(
                {
                    "message": "Username updated successfully",
                    "user": {
                        "id": user.id,
                        "username": user.username,
                        "email": user.email,
                        "role": getattr(user, 'role', 'user'),
                        "status": getattr(user, 'status', 'active'),
                        "is_admin": getattr(user, 'role', 'user') == 'admin',
                        "avatar": build_avatar_url(user.avatar),
                    },
                }
            ),
            200,
        )
    except Exception as e:
        db.session.rollback()
        logger.exception(f"Update username failed: {e}")
        return jsonify({"error": "Failed to update username"}), 500

# ------------------------------------------------------------------
# Update password
# ------------------------------------------------------------------
@auth_bp.put("/update-password")
@jwt_required()
def update_password():
    try:
        data = request.get_json(silent=True) or {}
        new_password = (data.get("password") or "").strip()
        if not new_password or len(new_password) < 6:
            return (
                jsonify({"error": "Password must be at least 6 characters"}),
                400,
            )

        identity = get_jwt_identity()
        if identity == 'admin_user':
            return jsonify({"error": "Cannot update admin password"}), 400

        uid = int(identity)
        user = User.query.get(uid)
        if not user:
            return jsonify({"error": "User not found"}), 404

        user.password_hash = generate_password_hash(
            new_password, method="pbkdf2:sha256"
        )
        db.session.commit()
        return jsonify({"message": "Password updated successfully"}), 200
    except Exception as e:
        db.session.rollback()
        logger.exception(f"Update password failed: {e}")
        return jsonify({"error": "Failed to update password"}), 500

# ------------------------------------------------------------------
# Forgot password
# ------------------------------------------------------------------
@auth_bp.post("/forgot-password")
def forgot_password():
    try:
        email = (
            (request.get_json(silent=True) or {}).get("email", "")
            .strip()
            .lower()
        )
        if not email:
            return jsonify({"error": "Email is required"}), 400

        user = User.query.filter_by(email=email).first()
        if user:
            logger.info(f"Password reset requested for email: {email}")
            # TODO: send reset email in production

        return (
            jsonify(
                {
                    "message": "If the email exists, reset instructions have been sent"
                }
            ),
            200,
        )
    except Exception as e:
        logger.exception(f"Forgot password failed: {e}")
        return jsonify({"error": "Failed to process request"}), 500

# ------------------------------------------------------------------
# Upload avatar
# ------------------------------------------------------------------
@auth_bp.post("/avatar")
@jwt_required()
def upload_avatar():
    try:
        if "avatar" not in request.files:
            return jsonify({"error": "No file part (avatar)"}), 400

        f = request.files["avatar"]
        if f.filename == "":
            return jsonify({"error": "No selected file"}), 400

        ext = os.path.splitext(f.filename)[1].lower().lstrip(".")
        if ext not in ALLOWED_EXTENSIONS:
            return jsonify({"error": "File type not allowed"}), 400

        filename = f"{uuid.uuid4().hex}.{ext}"
        save_path = UPLOADS_DIR / filename
        f.save(save_path)
        logger.info(f"Saved avatar to {save_path}")

        identity = get_jwt_identity()
        if identity == 'admin_user':
            return jsonify({"error": "Cannot update admin avatar"}), 400

        uid = int(identity)
        user = User.query.get(uid)
        if not user:
            return jsonify({"error": "User not found"}), 404

        old = user.avatar
        if old and old != "avtar.jpg":
            old_path = UPLOADS_DIR / old
            if old_path.exists():
                try:
                    old_path.unlink()
                except Exception as e:
                    logger.warning(f"Failed to delete old avatar: {old_path} - {e}")

        user.avatar = filename
        db.session.commit()
        db.session.refresh(user)

        url = build_avatar_url(user.avatar)
        return (
            jsonify(
                {
                    "message": "Avatar uploaded successfully",
                    "filename": filename,
                    "url": url,
                    "user": {
                        "id": user.id,
                        "username": user.username,
                        "email": user.email,
                        "role": getattr(user, 'role', 'user'),
                        "status": getattr(user, 'status', 'active'),
                        "is_admin": getattr(user, 'role', 'user') == 'admin',
                        "avatar": url,
                    },
                }
            ),
            200,
        )
    except Exception as e:
        db.session.rollback()
        logger.exception(f"Upload avatar failed: {e}")
        return jsonify({"error": f"Failed to upload avatar: {str(e)}"}), 500

# ------------------------------------------------------------------
# Serve uploaded files
# ------------------------------------------------------------------
@auth_bp.get("/uploads/<path:filename>")
def serve_uploads(filename):
    try:
        if not re.match(
            r"^[a-f0-9]{32}\.(jpg|jpeg|png|gif|webp)$", filename
        ) and filename != "avtar.jpg":
            return jsonify({"error": "Invalid filename"}), 400
        return send_from_directory(str(UPLOADS_DIR), filename)
    except NotFound:
        return jsonify({"error": "File not found"}), 404
    except Exception as e:
        logger.exception(f"Error serving file: {e}")
        return jsonify({"error": f"Internal server error: {str(e)}"}), 500

# ------------------------------------------------------------------
# Delete account
# ------------------------------------------------------------------
@auth_bp.delete("/delete-account")
@jwt_required()
def delete_account():
    try:
        identity = get_jwt_identity()
        if identity == 'admin_user':
            return jsonify({"error": "Cannot delete admin account"}), 400

        uid = int(identity)
        user = User.query.get(uid)
        if not user:
            return jsonify({"error": "User not found"}), 404

        # Schedule avatar deletion after the response is sent
        if user.avatar and user.avatar != "avtar.jpg":
            path = UPLOADS_DIR / user.avatar

            @after_this_request
            def remove_avatar_file(response):
                try:
                    path.unlink(missing_ok=True)
                    logger.info(f"Deleted avatar: {path}")
                except Exception as e:
                    logger.warning(f"Could not delete avatar: {e}")
                return response

        # Delete resumes
        resumes = Resume.query.filter_by(user_id=uid).all()
        for r in resumes:
            if hasattr(r, "file_path") and r.file_path:
                name = os.path.basename(r.file_path)
                fpath = UPLOADS_DIR / name
                if fpath.exists():
                    try:
                        fpath.unlink()
                    except Exception as e:
                        logger.warning(f"Could not delete resume file: {fpath} - {e}")
            db.session.delete(r)

        db.session.delete(user)
        db.session.commit()
        return jsonify({"message": "Account and associated data deleted"}), 200
    except Exception as e:
        db.session.rollback()
        logger.exception(f"Delete account failed: {e}")
        return jsonify({"error": f"Failed to delete account: {str(e)}"}), 500

# ------------------------------------------------------------------
# Alias for /user
# ------------------------------------------------------------------
@auth_bp.get("/me")
@jwt_required()
def me():
    try:
        identity = get_jwt_identity()
        
        # Handle special admin user
        if identity == 'admin_user':
            return jsonify({
                "user": {
                    "id": 0,
                    "username": "Admin",
                    "email": "admin@123.com",
                    "role": "admin",
                    "status": "active",
                    "is_admin": True,
                    "avatar": None
                }
            }), 200

        uid = int(identity)
        user = User.query.get(uid)
        if not user:
            return jsonify({"user": None}), 404

        return (
            jsonify(
                {
                    "user": {
                        "id": user.id,
                        "username": user.username,
                        "email": user.email,
                        "role": getattr(user, 'role', 'user'),
                        "status": getattr(user, 'status', 'active'),
                        "is_admin": getattr(user, 'role', 'user') == 'admin',
                        "blocked_at": getattr(user, 'blocked_at', None),
                        "blocked_reason": getattr(user, 'blocked_reason', None),
                        "last_login": getattr(user, 'last_login', None),
                        "avatar": build_avatar_url(user.avatar),
                    }
                }
            ),
            200,
        )
    except Exception as e:
        logger.exception(f"Get me failed: {e}")
        return jsonify({"error": f"Failed to fetch user: {str(e)}"}), 500
