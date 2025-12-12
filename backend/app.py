import os
import traceback
import logging
from flask import Flask, jsonify, Blueprint, request
from config import Config
from db import init_db, db
from auth import auth_bp, upload_avatar as _upload_avatar, build_avatar_url
from resumes import resumes_bp
from export import export_bp
from ai import ai_bp
from flask_cors import CORS
from flask_jwt_extended import JWTManager, jwt_required, get_jwt_identity, create_access_token, create_refresh_token  # ADDED: JWT token creation functions
from models import User

from admin_routes import admin_bp  # add new

def create_app():
    app = Flask(__name__, static_folder=None)

    # Configure logging
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    logger = logging.getLogger(__name__)
    logger.info("Starting application initialization...")

    # Disable strict slashes
    app.url_map.strict_slashes = False
    logger.info("Strict slashes disabled")

    # Load configuration from Config
    app.config.from_object(Config)
    logger.info("Configuration loaded from Config class")

    # --- JWT FIXES ---
    # Keep sub verification ON (standards-compliant)
    app.config.setdefault("JWT_VERIFY_SUB", True)

    # Prepare CORS origins
    origins_value = app.config.get('CORS_ORIGINS', 'http://localhost:5173')
    if isinstance(origins_value, str):
        cors_origins = [o.strip() for o in origins_value.split(',') if o.strip()]
    else:
        cors_origins = origins_value

    # CORS config
    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        expose_headers=["Authorization"]
    )
    logger.info(f"CORS configured for origins: {cors_origins}")

    # Initialize JWT
    jwt = JWTManager(app)
    logger.info("JWT initialized")

    # Force identity -> string for PyJWT >= 2.10
    @jwt.user_identity_loader
    def user_identity_lookup(identity):
        return str(identity)

    # Friendly JSON error responses for JWT
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({"error": "token_expired", "message": "The access token has expired"}), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return jsonify({"error": "invalid_token", "message": "Access token is invalid"}), 401

    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return jsonify({"error": "missing_token", "message": "Access token required"}), 401

    # Initialize DB
    init_db(app)
    logger.info("Database initialized")

    # NEW: Admin login endpoint for hardcoded admin credentials
    @app.route('/api/auth/admin-login', methods=['POST'])
    def admin_login():
        """Special endpoint for hardcoded admin login"""
        try:
            logger.info("Admin login attempt received")
            data = request.get_json()
            email = data.get('email', '').strip()
            password = data.get('password', '').strip()
            
            logger.info(f"Admin login attempt with email: {email}")
            
            # Check hardcoded admin credentials
            if email == "Admin@123.com" and password == "Admin":
                logger.info("Valid admin credentials provided")
                
                # Create JWT tokens for special admin user
                access_token = create_access_token(identity='admin_user')
                refresh_token = create_refresh_token(identity='admin_user')
                
                logger.info("JWT tokens created for admin user")
                
                return jsonify({
                    'success': True,
                    'message': 'Admin authentication successful',
                    'access_token': access_token,
                    'refresh_token': refresh_token,
                    'user': {
                        'id': 'admin_user',
                        'username': 'Admin',
                        'email': email,
                        'is_admin': True,
                        'avatar': None
                    }
                }), 200
            else:
                logger.warning(f"Invalid admin credentials: {email}")
                return jsonify({
                    'success': False,
                    'message': 'Invalid admin credentials'
                }), 401
                
        except Exception as e:
            logger.error(f"Admin authentication error: {str(e)}")
            logger.error(traceback.format_exc())
            return jsonify({
                'success': False,
                'message': 'Admin authentication failed',
                'error': str(e)
            }), 500

    # NEW: Admin token refresh endpoint
    @app.route('/api/auth/admin-refresh', methods=['POST'])
    @jwt_required(refresh=True)
    def admin_refresh():
        """Refresh tokens for admin user"""
        try:
            current_user_id = get_jwt_identity()
            logger.info(f"Token refresh request from: {current_user_id}")
            
            if current_user_id == 'admin_user':
                # Create new access token for admin
                new_access_token = create_access_token(identity='admin_user')
                logger.info("New access token created for admin user")
                
                return jsonify({
                    'success': True,
                    'access_token': new_access_token,
                    'message': 'Admin token refreshed successfully'
                }), 200
            else:
                return jsonify({
                    'success': False,
                    'message': 'Invalid user for admin refresh'
                }), 401
                
        except Exception as e:
            logger.error(f"Admin token refresh error: {str(e)}")
            return jsonify({
                'success': False,
                'message': 'Token refresh failed',
                'error': str(e)
            }), 500

    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(resumes_bp, url_prefix="/api/resumes")
    app.register_blueprint(export_bp, url_prefix="/api/export")
    app.register_blueprint(ai_bp, url_prefix="/api/ai")

    app.register_blueprint(admin_bp)  # add new

    logger.info("All blueprints registered")

    # NEW: User blueprint to match frontend /api/user/* calls
    user_bp = Blueprint("user_bp", __name__)

    @user_bp.get("/profile")
    @jwt_required()
    def user_profile():
        uid_str = get_jwt_identity()
        logger.info(f"Profile request for user: {uid_str}")
        
        # Handle special admin user
        if uid_str == 'admin_user':
            return jsonify({
                "id": "admin_user",
                "username": "Admin",
                "email": "Admin@123.com",
                "avatar": None,
                "is_admin": True
            }), 200
        
        # Handle regular users
        try:
            uid = int(uid_str)
            user = User.query.get(uid)
            if not user:
                return jsonify({"error": "User not found"}), 404
            return jsonify({
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "avatar": build_avatar_url(user.avatar),
                "is_admin": False
            }), 200
        except ValueError:
            return jsonify({"error": "Invalid user ID"}), 400

    @user_bp.put("/profile")
    @jwt_required()
    def user_profile_update():
        data = request.get_json(silent=True) or {}
        username = (data.get("username") or "").strip()
        uid_str = get_jwt_identity()
        
        # Handle special admin user
        if uid_str == 'admin_user':
            return jsonify({
                "id": "admin_user",
                "username": "Admin",
                "email": "Admin@123.com",
                "avatar": None,
                "is_admin": True,
                "message": "Admin profile cannot be modified"
            }), 200
        
        # Handle regular users
        try:
            uid = int(uid_str)
            user = User.query.get(uid)
            if not user:
                return jsonify({"error": "User not found"}), 404

            if username:
                conflict = User.query.filter(User.username.ilike(username), User.id != uid).first()
                if conflict:
                    return jsonify({"error": "Username already taken"}), 409
                user.username = username
                db.session.commit()

            return jsonify({
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "avatar": build_avatar_url(user.avatar),
                "is_admin": False
            }), 200
        except ValueError:
            return jsonify({"error": "Invalid user ID"}), 400

    @user_bp.post("/avatar")
    @jwt_required()
    def user_avatar_upload():
        uid_str = get_jwt_identity()
        
        # Block avatar upload for admin user
        if uid_str == 'admin_user':
            return jsonify({
                "error": "Avatar upload not available for admin user"
            }), 400
        
        # Delegate to auth's upload_avatar for regular users
        return _upload_avatar()

    app.register_blueprint(user_bp, url_prefix="/api/user")

    # Health check
    @app.get("/api/health")
    def health():
        return jsonify({
            "status": "ok",
            "service": "backend",
            "database": "connected" if app.config.get('SQLALCHEMY_DATABASE_URI') else "disconnected"
        })

    # NEW: Auth verification endpoint that handles admin user
    @app.route('/api/auth/verify', methods=['GET'])
    @jwt_required()
    def verify_auth():
        """Verify JWT token - handles both regular users and admin"""
        try:
            current_user_id = get_jwt_identity()
            logger.info(f"Auth verification for: {current_user_id}")
            
            if current_user_id == 'admin_user':
                return jsonify({
                    'success': True,
                    'user': {
                        'id': 'admin_user',
                        'username': 'Admin',
                        'email': 'Admin@123.com',
                        'is_admin': True
                    },
                    'message': 'Admin authentication verified'
                }), 200
            else:
                # Handle regular user verification
                try:
                    uid = int(current_user_id)
                    user = User.query.get(uid)
                    if not user:
                        return jsonify({
                            'success': False,
                            'message': 'User not found'
                        }), 401
                    
                    return jsonify({
                        'success': True,
                        'user': {
                            'id': user.id,
                            'username': user.username,
                            'email': user.email,
                            'is_admin': False
                        },
                        'message': 'User authentication verified'
                    }), 200
                except ValueError:
                    return jsonify({
                        'success': False,
                        'message': 'Invalid user identity'
                    }), 401
                    
        except Exception as e:
            logger.error(f"Auth verification error: {str(e)}")
            return jsonify({
                'success': False,
                'message': 'Authentication verification failed',
                'error': str(e)
            }), 401

    # Global error handler
    @app.errorhandler(Exception)
    def handle_exception(e):
        logger.error(f"Unhandled exception: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({
            "error": str(e),
            "type": e.__class__.__name__,
            "trace": traceback.format_exc()
        }), 500

    logger.info("Application created successfully")
    return app

# ADD: expose module-level app so flask CLI finds it
app = create_app()  

if __name__ == "__main__":
    app = create_app()
    port = int(os.environ.get("PORT", 5001))
    logger = logging.getLogger(__name__)
    logger.info(f"Starting server on port {port}")
    app.run(host="0.0.0.0", port=port, debug=True)
