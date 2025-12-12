# File: admin_routes.py - COMPLETE WORKING VERSION
# ==================================================================
# IMPORTS
# ==================================================================
from flask import Blueprint, jsonify, request, make_response
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from sqlalchemy import func, desc, and_, or_
from db import db
from models import User, Template, Resume, PersonalDetail, Experience, Education, Skill, ResumeSection
from auth import build_avatar_url
import logging
import csv
import io
import json
import random
import traceback
import os
from werkzeug.utils import secure_filename

# ------------------------------------------------------------------
# File Upload Configuration
# ------------------------------------------------------------------
UPLOAD_FOLDER = 'uploads/templates'
ALLOWED_EXTENSIONS = {'jsx', 'js'}
ALLOWED_IMAGES = {'png', 'jpg', 'jpeg', 'gif'}

def allowed_file(filename, allowed_set):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_set


logger = logging.getLogger(__name__)

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

# ==================================================================
# ADMIN DECORATOR
# ==================================================================
def admin_required(f):
    """Enhanced decorator that handles both regular users and hardcoded admin"""
    def decorated_function(*args, **kwargs):
        try:
            current_user_id = get_jwt_identity()
            logger.info(f"Admin access attempt - User ID: {current_user_id}")
            
            if not current_user_id:
                logger.warning("Admin access denied - No user identity in JWT")
                return jsonify({
                    'success': False,
                    'message': 'Authentication required - no user identity found',
                    'error': 'NO_USER_IDENTITY',
                    'code': 'AUTH_001'
                }), 401

            # Handle special admin user (hardcoded admin)
            if current_user_id == 'admin_user':
                logger.info("Special hardcoded admin user access granted")
                return f(*args, **kwargs)
            
            # Handle regular users - verify they exist in database
            try:
                uid = int(current_user_id)
                user = User.query.get(uid)
                if not user:
                    logger.warning(f"Admin access denied - User {current_user_id} not found in database")
                    return jsonify({
                        'success': False,
                        'message': 'User not found in database',
                        'error': 'USER_NOT_FOUND',
                        'code': 'AUTH_002'
                    }), 401
                
                # Check if user has admin role
                if hasattr(user, 'role') and user.role == 'admin':
                    logger.info(f"Database admin user access granted - User {user.username} (ID: {current_user_id})")
                    return f(*args, **kwargs)
                else:
                    logger.warning(f"Admin access denied - User {user.username} is not admin")
                    return jsonify({
                        'success': False,
                        'message': 'Admin privileges required',
                        'error': 'NOT_ADMIN',
                        'code': 'AUTH_003'
                    }), 403
                    
            except ValueError:
                logger.error(f"Invalid user ID format: {current_user_id}")
                return jsonify({
                    'success': False,
                    'message': 'Invalid user identity format',
                    'error': 'INVALID_USER_ID',
                    'code': 'AUTH_004'
                }), 401
                
        except Exception as e:
            logger.error(f"Admin authentication error: {str(e)}")
            return jsonify({
                'success': False,
                'message': 'Authentication system error',
                'error': 'AUTH_SYSTEM_ERROR',
                'code': 'AUTH_005',
                'details': str(e)
            }), 401
    
    decorated_function.__name__ = f.__name__
    return decorated_function

# ==================================================================
# HELPER FUNCTIONS
# ==================================================================
def analyze_industries(job_titles):
    """Analyze job titles to categorize by industry"""
    industry_keywords = {
        'Technology': ['developer', 'engineer', 'programmer', 'software', 'tech', 'it', 'data', 'analyst', 'architect', 'devops'],
        'Healthcare': ['doctor', 'nurse', 'medical', 'health', 'physician', 'therapist', 'pharmacist', 'dentist'],
        'Finance': ['finance', 'accountant', 'banking', 'financial', 'analyst', 'investment', 'insurance', 'auditor'],
        'Education': ['teacher', 'professor', 'education', 'instructor', 'tutor', 'principal', 'academic'],
        'Marketing': ['marketing', 'sales', 'brand', 'advertising', 'promotion', 'digital', 'social media'],
        'Management': ['manager', 'director', 'executive', 'supervisor', 'lead', 'head', 'coordinator', 'administrator'],
        'Design': ['designer', 'design', 'creative', 'artist', 'graphic', 'ui', 'ux', 'visual'],
        'Consulting': ['consultant', 'advisor', 'specialist', 'expert', 'strategist']
    }
    
    industry_counts = {industry: 0 for industry in industry_keywords.keys()}
    industry_counts['Other'] = 0
    
    for title in job_titles:
        if not title:
            continue
        title_lower = title.lower()
        categorized = False
        
        for industry, keywords in industry_keywords.items():
            if any(keyword in title_lower for keyword in keywords):
                industry_counts[industry] += 1
                categorized = True
                break
        
        if not categorized:
            industry_counts['Other'] += 1
    
    # Convert to list format and filter out empty industries
    industry_analysis = [{'industry': industry, 'count': count, 'percentage': 0} 
                        for industry, count in industry_counts.items() if count > 0]
    
    # Calculate percentages
    total_jobs = sum(item['count'] for item in industry_analysis)
    if total_jobs > 0:
        for item in industry_analysis:
            item['percentage'] = round((item['count'] / total_jobs) * 100, 1)
    
    # Sort by count
    industry_analysis.sort(key=lambda x: x['count'], reverse=True)
    return industry_analysis

# ------------------------------------------------------------------
# Health Check Endpoint
# ------------------------------------------------------------------
@admin_bp.route('/health', methods=['GET'])
def admin_health_check():
    """Simple health check endpoint for admin module"""
    try:
        db.session.execute(db.text('SELECT 1')).fetchone()
        return jsonify({
            'success': True,
            'status': 'healthy',
            'module': 'admin',
            'timestamp': datetime.utcnow().isoformat(),
            'database': 'connected',
            'message': 'Admin module is operational'
        })
    except Exception as e:
        logger.error(f"Admin health check failed: {str(e)}")
        return jsonify({
            'success': False,
            'status': 'unhealthy',
            'module': 'admin',
            'error': str(e),
            'timestamp': datetime.utcnow().isoformat()
        }), 500

# ------------------------------------------------------------------
# Dashboard Statistics
# ------------------------------------------------------------------
@admin_bp.route('/dashboard/stats', methods=['GET'])
@jwt_required()
@admin_required
def get_dashboard_stats():
    """Get comprehensive dashboard statistics"""
    try:
        logger.info("Fetching dashboard statistics...")
        
        now = datetime.utcnow()
        today_start = datetime(now.year, now.month, now.day)
        thirty_days_ago = now - timedelta(days=30)
        seven_days_ago = now - timedelta(days=7)
        
        # Basic counts with error handling
        try:
            total_users = User.query.count()
        except Exception as e:
            logger.error(f"Error counting users: {e}")
            total_users = 0
            
        try:
            total_resumes = Resume.query.count()
        except Exception as e:
            logger.error(f"Error counting resumes: {e}")
            total_resumes = 0
        
        # Today's stats
        try:
            today_signups = User.query.filter(User.created_at >= today_start).count()
            today_resumes = Resume.query.filter(Resume.created_at >= today_start).count()
        except Exception as e:
            logger.error(f"Error counting today's stats: {e}")
            today_signups = 0
            today_resumes = 0
        
        # Active users (users who created/updated resume in last 30 days)
        try:
            active_users = db.session.query(func.count(func.distinct(Resume.user_id))).filter(
                Resume.updated_at >= thirty_days_ago
            ).scalar() or 0
        except Exception as e:
            logger.error(f"Error counting active users: {e}")
            active_users = 0
        
        # Weekly stats for trend analysis
        try:
            weekly_users = User.query.filter(User.created_at >= seven_days_ago).count()
            weekly_resumes = Resume.query.filter(Resume.created_at >= seven_days_ago).count()
        except Exception as e:
            logger.error(f"Error counting weekly stats: {e}")
            weekly_users = 0
            weekly_resumes = 0
        
        # Completed resumes (resumes with personal details)
        try:
            completed_resumes = db.session.query(Resume).join(PersonalDetail).filter(
                and_(
                    PersonalDetail.firstName.isnot(None),
                    PersonalDetail.lastName.isnot(None)
                )
            ).count()
        except Exception as e:
            logger.error(f"Error counting completed resumes: {e}")
            completed_resumes = 0
        
        completion_rate = (completed_resumes / total_resumes * 100) if total_resumes > 0 else 0
        
        # Additional comprehensive stats
        try:
            total_skills = Skill.query.count()
            total_experiences = Experience.query.count()
            total_education = Education.query.count()
            total_personal_details = PersonalDetail.query.count()
        except Exception as e:
            logger.error(f"Error counting additional stats: {e}")
            total_skills = total_experiences = total_education = total_personal_details = 0
        
        # Theme statistics for popular templates
        try:
            theme_stats = db.session.query(
                Resume.theme, func.count(Resume.id).label('count')
            ).group_by(Resume.theme).order_by(desc('count')).limit(5).all()
            
            popular_themes = [{'theme': theme or 'Default', 'count': count} for theme, count in theme_stats]
        except Exception as e:
            logger.error(f"Error getting theme stats: {e}")
            popular_themes = []
        
        # User engagement metrics
        try:
            users_with_resumes = db.session.query(func.count(func.distinct(Resume.user_id))).scalar() or 0
            engagement_rate = (users_with_resumes / total_users * 100) if total_users > 0 else 0
        except Exception as e:
            logger.error(f"Error calculating engagement: {e}")
            engagement_rate = 0
        
        stats = {
            'totalUsers': total_users,
            'activeUsers': active_users,
            'totalResumes': total_resumes,
            'completedResumes': completed_resumes,
            'todaySignups': today_signups,
            'todayResumes': today_resumes,
            'weeklyUsers': weekly_users,
            'weeklyResumes': weekly_resumes,
            'avgCompletionRate': round(completion_rate, 1),
            'engagementRate': round(engagement_rate, 1),
            'totalSkills': total_skills,
            'totalExperiences': total_experiences,
            'totalEducation': total_education,
            'totalPersonalDetails': total_personal_details,
            'popularThemes': popular_themes,
            'lastUpdated': now.isoformat()
        }
        
        logger.info(f"Dashboard stats successfully fetched: {len(stats)} metrics")
        return jsonify({
            'success': True,
            'stats': stats,
            'message': 'Dashboard statistics retrieved successfully'
        })
        
    except Exception as e:
        logger.error(f"Critical error fetching dashboard stats: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch dashboard statistics',
            'error': str(e),
            'code': 'DASHBOARD_001'
        }), 500

# ------------------------------------------------------------------
# Get Users
# ------------------------------------------------------------------
@admin_bp.route('/users', methods=['GET'])
@jwt_required()
@admin_required
def get_admin_users():
    """Get users with pagination and search"""
    try:
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 10))
        search = request.args.get('search', '').strip()
        
        logger.info(f"Fetching users - Page: {page}, Limit: {limit}, Search: '{search}'")
        
        # Base query
        query = User.query
        
        # Apply search filter
        if search:
            query = query.filter(or_(
                User.username.ilike(f'%{search}%'),
                User.email.ilike(f'%{search}%')
            ))
        
        # Get total count before pagination
        total = query.count()
        
        # Apply pagination and ordering
        users = query.order_by(desc(User.created_at)).offset((page - 1) * limit).limit(limit).all()
        
        # Read from actual database columns
        users_data = []
        for user in users:
            try:
                # Get resume statistics
                resume_count = Resume.query.filter_by(user_id=user.id).count()
                
                # Get last resume activity
                last_resume = Resume.query.filter_by(user_id=user.id).order_by(desc(Resume.updated_at)).first()
                last_activity = last_resume.updated_at if last_resume else user.created_at
                
                # Get completed resumes (with personal details)
                completed_user_resumes = db.session.query(Resume).join(PersonalDetail).filter(
                    and_(
                        Resume.user_id == user.id,
                        PersonalDetail.firstName.isnot(None),
                        PersonalDetail.lastName.isnot(None)
                    )
                ).count()
                
                user_completion_rate = (completed_user_resumes / resume_count * 100) if resume_count > 0 else 0
                
                # Use actual database columns
                user_status = getattr(user, 'status', 'active')
                user_role = getattr(user, 'role', 'user')
                
                users_data.append({
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'created_at': user.created_at.isoformat(),
                    'avatar': build_avatar_url(user.avatar),
                    
                    # READ FROM DATABASE COLUMNS
                    'status': user_status,
                    'role': user_role,
                    'blocked_at': getattr(user, 'blocked_at', None),
                    'blocked_reason': getattr(user, 'blocked_reason', None),
                    'last_login': getattr(user, 'last_login', None),
                    
                    # COMPUTED FLAGS (for backwards compatibility)
                    'isActive': user_status == 'active',
                    'isBlocked': user_status == 'blocked', 
                    'isAdmin': user_role == 'admin',
                    
                    # Resume statistics
                    'resumeCount': resume_count,
                    'completedResumes': completed_user_resumes,
                    'completionRate': round(user_completion_rate, 1),
                    'lastActivity': last_activity.isoformat(),
                })
                
            except Exception as e:
                logger.error(f"Error processing user {user.id}: {e}")
                
                # Fallback data with actual columns
                user_status = getattr(user, 'status', 'active')
                user_role = getattr(user, 'role', 'user')
                
                users_data.append({
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'created_at': user.created_at.isoformat(),
                    'avatar': build_avatar_url(user.avatar),
                    'status': user_status,
                    'role': user_role,
                    'blocked_at': getattr(user, 'blocked_at', None),
                    'blocked_reason': getattr(user, 'blocked_reason', None),
                    'last_login': getattr(user, 'last_login', None),
                    'isActive': user_status == 'active',
                    'isBlocked': user_status == 'blocked',
                    'isAdmin': user_role == 'admin',
                    'resumeCount': 0,
                    'completedResumes': 0,
                    'completionRate': 0,
                    'lastActivity': user.created_at.isoformat(),
                })
        
        logger.info(f"Successfully fetched {len(users_data)} users out of {total} total")
        
        return jsonify({
            'success': True,
            'users': users_data,
            'total': total,
            'page': page,
            'limit': limit,
            'totalPages': (total + limit - 1) // limit,
            'hasNext': page * limit < total,
            'hasPrev': page > 1
        })
        
    except Exception as e:
        logger.error(f"Error fetching admin users: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch users',
            'error': str(e),
            'code': 'USERS_001'
        }), 500

# ------------------------------------------------------------------
# Get User Details
# ------------------------------------------------------------------
@admin_bp.route('/users/<int:user_id>', methods=['GET'])
@jwt_required()
@admin_required
def get_user_details(user_id):
    """Get detailed user information"""
    try:
        logger.info(f"Fetching details for user ID: {user_id}")
        
        user = User.query.get(user_id)
        if not user:
            return jsonify({
                'success': False,
                'message': f'User with ID {user_id} not found',
                'code': 'USER_NOT_FOUND'
            }), 404
        
        # Get user's resumes with detailed information
        resumes = Resume.query.filter_by(user_id=user_id).all()
        resume_count = len(resumes)
        
        # Detailed resume analysis
        resume_details = []
        completed_resumes = 0
        total_sections = 0
        
        for resume in resumes:
            # Check completion status
            personal_detail = PersonalDetail.query.filter_by(resume_id=resume.id).first()
            has_personal = personal_detail and personal_detail.firstName and personal_detail.lastName
            
            experiences_count = Experience.query.filter_by(resume_id=resume.id).count()
            education_count = Education.query.filter_by(resume_id=resume.id).count()
            skills_count = Skill.query.filter_by(resume_id=resume.id).count()
            
            sections_completed = sum([
                bool(has_personal),
                bool(experiences_count > 0),
                bool(education_count > 0),
                bool(skills_count > 0)
            ])
            
            if has_personal:
                completed_resumes += 1
            
            total_sections += sections_completed
            
            resume_details.append({
                'id': resume.id,
                'title': resume.title,
                'theme': resume.theme,
                'created_at': resume.created_at.isoformat(),
                'updated_at': resume.updated_at.isoformat(),
                'hasPersonalDetails': has_personal,
                'experiencesCount': experiences_count,
                'educationCount': education_count,
                'skillsCount': skills_count,
                'sectionsCompleted': sections_completed,
                'completionPercentage': round((sections_completed / 4) * 100, 1)
            })
        
        # Count related data across all resumes
        total_skills = db.session.query(func.count(Skill.id)).join(Resume).filter(Resume.user_id == user_id).scalar() or 0
        total_experiences = db.session.query(func.count(Experience.id)).join(Resume).filter(Resume.user_id == user_id).scalar() or 0
        total_education = db.session.query(func.count(Education.id)).join(Resume).filter(Resume.user_id == user_id).scalar() or 0
        
        # Activity dates
        last_resume_date = None
        last_activity_date = None
        first_resume_date = None
        
        if resumes:
            last_resume = max(resumes, key=lambda r: r.created_at)
            first_resume = min(resumes, key=lambda r: r.created_at)
            last_activity = max(resumes, key=lambda r: r.updated_at)
            
            last_resume_date = last_resume.created_at.isoformat()
            first_resume_date = first_resume.created_at.isoformat()
            last_activity_date = last_activity.updated_at.isoformat()
        
        # Calculate completion rate and activity score
        completion_rate = (completed_resumes / resume_count * 100) if resume_count > 0 else 0
        activity_score = min(100, (total_sections / max(1, resume_count)) * 25)
        days_since_join = (datetime.utcnow() - user.created_at).days
        
        user_data = {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'created_at': user.created_at.isoformat(),
            'avatar': build_avatar_url(user.avatar),
            'status': getattr(user, 'status', 'active'),
            'role': getattr(user, 'role', 'user'),
            'blocked_at': getattr(user, 'blocked_at', None),
            'blocked_reason': getattr(user, 'blocked_reason', None),
            'last_login': getattr(user, 'last_login', None),
            'isActive': getattr(user, 'status', 'active') == 'active',
            'isBlocked': getattr(user, 'status', 'active') == 'blocked',
            'isAdmin': getattr(user, 'role', 'user') == 'admin',
            'resumeCount': resume_count,
            'completedResumes': completed_resumes,
            'completionRate': round(completion_rate, 1),
            'totalSkills': total_skills,
            'totalExperiences': total_experiences,
            'totalEducation': total_education,
            'activityScore': round(activity_score, 1),
            'daysSinceJoin': days_since_join,
            'lastResumeDate': last_resume_date,
            'firstResumeDate': first_resume_date,
            'lastActivityDate': last_activity_date,
            'resumeDetails': resume_details
        }
        
        return jsonify({
            'success': True,
            'user': user_data,
            'message': 'User details retrieved successfully'
        })
        
    except Exception as e:
        logger.error(f"Error fetching user details for {user_id}: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch user details',
            'error': str(e),
            'code': 'USER_DETAILS_001'
        }), 500

# ------------------------------------------------------------------
# Update User
# ------------------------------------------------------------------
@admin_bp.route('/users/<int:user_id>', methods=['PUT'])
@jwt_required()
@admin_required
def update_user(user_id):
    """Update user information"""
    try:
        data = request.get_json()
        logger.info(f"📝 Updating user {user_id} with data: {data}")
        
        user = User.query.get(user_id)
        if not user:
            return jsonify({
                'success': False,
                'message': f'User with ID {user_id} not found'
            }), 404
        
        # Extract data
        username = data.get('username', '').strip()
        email = data.get('email', '').strip()
        is_active = data.get('is_active', True)
        is_admin = data.get('is_admin', False)
        is_blocked = data.get('is_blocked', False)
        
        # Validation
        if not username:
            return jsonify({'success': False, 'message': 'Username is required'}), 400
        if not email:
            return jsonify({'success': False, 'message': 'Email is required'}), 400
        
        # Check conflicts
        username_conflict = User.query.filter(
            and_(User.username == username, User.id != user_id)
        ).first()
        if username_conflict:
            return jsonify({'success': False, 'message': 'Username already exists'}), 409
        
        email_conflict = User.query.filter(
            and_(User.email == email, User.id != user_id)
        ).first()
        if email_conflict:
            return jsonify({'success': False, 'message': 'Email already exists'}), 409
        
        # Store old values for logging
        old_status = getattr(user, 'status', 'active')
        old_role = getattr(user, 'role', 'user')
        
        # Actually update the database columns
        user.username = username
        user.email = email
        
        # Set status based on flags
        if is_blocked:
            user.status = 'blocked'
            if hasattr(user, 'blocked_at'):
                user.blocked_at = datetime.utcnow()
            if hasattr(user, 'blocked_reason'):
                user.blocked_reason = 'Blocked by administrator'
            logger.info(f"🚫 User {user_id} blocked")
        elif is_active:
            user.status = 'active'
            if hasattr(user, 'blocked_at'):
                user.blocked_at = None
            if hasattr(user, 'blocked_reason'):
                user.blocked_reason = None
            logger.info(f"✅ User {user_id} activated")
        else:
            user.status = 'inactive'
            logger.info(f"💤 User {user_id} deactivated")
        
        # Set role
        user.role = 'admin' if is_admin else 'user'
        
        if is_admin and old_role != 'admin':
            logger.info(f"👑 User {user_id} promoted to admin")
        elif not is_admin and old_role == 'admin':
            logger.info(f"👤 User {user_id} demoted from admin")
        
        # COMMIT THE CHANGES!
        db.session.commit()
        
        logger.info(f"✅ User {user_id} updated successfully: status={user.status}, role={user.role}")
        
        return jsonify({
            'success': True,
            'message': 'User updated successfully',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'status': user.status,
                'role': user.role,
                'blocked_at': getattr(user, 'blocked_at', None),
                'blocked_reason': getattr(user, 'blocked_reason', None),
                'isActive': user.status == 'active',
                'isBlocked': user.status == 'blocked',
                'isAdmin': user.role == 'admin',
                'avatar': build_avatar_url(user.avatar)
            }
        })
        
    except Exception as e:
        logger.error(f"❌ Error updating user {user_id}: {str(e)}")
        db.session.rollback()
        return jsonify({
            'success': False, 
            'message': 'Failed to update user', 
            'error': str(e)
        }), 500

# ------------------------------------------------------------------
# Block User
# ------------------------------------------------------------------
@admin_bp.route('/users/<int:user_id>/block', methods=['PATCH'])
@jwt_required()
@admin_required
def block_user(user_id):
    """Block user account"""
    try:
        # Handle optional JSON body gracefully
        data = request.get_json(silent=True) or {}
        reason = data.get('reason', 'Blocked by administrator')
        
        user = User.query.get(user_id)
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        logger.info(f"🚫 Blocking user {user_id}: {user.username}")
        
        # Update user status
        user.status = 'blocked'
        if hasattr(user, 'blocked_at'):
            user.blocked_at = datetime.utcnow()
        if hasattr(user, 'blocked_reason'):
            user.blocked_reason = reason
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'User blocked successfully',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'status': user.status,
                'role': getattr(user, 'role', 'user'),
                'blocked_at': user.blocked_at.isoformat() if hasattr(user, 'blocked_at') and user.blocked_at else None,
                'blocked_reason': getattr(user, 'blocked_reason', None),
                'isActive': user.status == 'active',
                'isBlocked': user.status == 'blocked',
                'isAdmin': getattr(user, 'role', 'user') == 'admin'
            }
        }), 200
        
    except Exception as e:
        logger.error(f"❌ Error blocking user {user_id}: {str(e)}")
        logger.error(traceback.format_exc())
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to block user', 'error': str(e)}), 500

# ------------------------------------------------------------------
# Unblock User
# ------------------------------------------------------------------
@admin_bp.route('/users/<int:user_id>/unblock', methods=['PATCH'])
@jwt_required()
@admin_required
def unblock_user(user_id):
    """Unblock user account"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        logger.info(f"🔓 Unblocking user {user_id}: {user.username}")
        
        # Update user status
        user.status = 'active'
        if hasattr(user, 'blocked_at'):
            user.blocked_at = None
        if hasattr(user, 'blocked_reason'):
            user.blocked_reason = None
        
        db.session.commit()
        
        return jsonify({
            'success': True, 
            'message': 'User unblocked successfully',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'status': user.status,
                'role': getattr(user, 'role', 'user'),
                'blocked_at': None,
                'blocked_reason': None,
                'isActive': user.status == 'active',
                'isBlocked': user.status == 'blocked',
                'isAdmin': getattr(user, 'role', 'user') == 'admin'
            }
        }), 200
        
    except Exception as e:
        logger.error(f"❌ Error unblocking user {user_id}: {str(e)}")
        logger.error(traceback.format_exc())
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to unblock user', 'error': str(e)}), 500

# ------------------------------------------------------------------
# Delete User
# ------------------------------------------------------------------
@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@jwt_required()
@admin_required
def delete_user(user_id):
    """Delete user and all related data"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        logger.info(f"🗑️ Deleting user {user_id}: {user.username}")
        
        # Delete related data first (due to foreign key constraints)
        resumes = Resume.query.filter_by(user_id=user_id).all()
        for resume in resumes:
            # Delete resume sections
            PersonalDetail.query.filter_by(resume_id=resume.id).delete()
            Experience.query.filter_by(resume_id=resume.id).delete()
            Education.query.filter_by(resume_id=resume.id).delete()
            Skill.query.filter_by(resume_id=resume.id).delete()
            ResumeSection.query.filter_by(resume_id=resume.id).delete()
            db.session.delete(resume)
        
        # Delete user
        db.session.delete(user)
        db.session.commit()
        
        logger.info(f"✅ User {user_id} deleted successfully")
        
        return jsonify({'success': True, 'message': 'User deleted successfully'})
        
    except Exception as e:
        logger.error(f"❌ Error deleting user {user_id}: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to delete user', 'error': str(e)}), 500

# ------------------------------------------------------------------
# Get Resumes
# ------------------------------------------------------------------
@admin_bp.route('/resumes', methods=['GET'])
@jwt_required()
@admin_required
def get_admin_resumes():
    """Get resumes with enhanced filtering and user information"""
    try:
        page = int(request.args.get('page', 1))
        limit = int(request.args.get('limit', 10))
        search = request.args.get('search', '').strip()
        include_user = request.args.get('include_user', 'true').lower() == 'true'
        sort = request.args.get('sort', 'updated_at')
        order = request.args.get('order', 'desc')
        
        logger.info(f"Fetching resumes - Page: {page}, Limit: {limit}, Search: '{search}', Include User: {include_user}")
        
        # Base query with user join if requested
        if include_user:
            query = db.session.query(Resume, User).join(User, Resume.user_id == User.id)
        else:
            query = Resume.query
        
        # Apply search filter
        if search:
            if include_user:
                query = query.filter(or_(
                    Resume.title.ilike(f'%{search}%'),
                    User.username.ilike(f'%{search}%'),
                    User.email.ilike(f'%{search}%')
                ))
            else:
                query = query.filter(Resume.title.ilike(f'%{search}%'))
        
        # Get total count before pagination
        total = query.count()
        
        # Apply sorting
        if sort == 'created_at':
            sort_column = Resume.created_at
        elif sort == 'updated_at':
            sort_column = Resume.updated_at
        elif sort == 'title':
            sort_column = Resume.title
        else:
            sort_column = Resume.created_at
        
        if order == 'desc':
            sort_column = desc(sort_column)
        
        # Apply pagination and ordering
        results = query.order_by(sort_column).offset((page - 1) * limit).limit(limit).all()
        
        # Process results
        resumes_data = []
        for result in results:
            if include_user:
                resume, user = result
            else:
                resume = result
                user = User.query.get(resume.user_id)
            
            # Get resume completion data
            try:
                personal_detail = PersonalDetail.query.filter_by(resume_id=resume.id).first()
                has_personal = personal_detail and personal_detail.firstName and personal_detail.lastName
                
                experiences_count = Experience.query.filter_by(resume_id=resume.id).count()
                education_count = Education.query.filter_by(resume_id=resume.id).count()
                skills_count = Skill.query.filter_by(resume_id=resume.id).count()
                
                sections_completed = sum([
                    bool(has_personal),
                    bool(experiences_count > 0),
                    bool(education_count > 0),
                    bool(skills_count > 0)
                ])
                
                completion_percentage = round((sections_completed / 4) * 100, 1)
                
                resume_data = {
                    'id': resume.id,
                    'title': resume.title,
                    'theme': resume.theme or 'Default',
                    'created_at': resume.created_at.isoformat(),
                    'updated_at': resume.updated_at.isoformat(),
                    'user_id': resume.user_id,
                    'completionPercentage': completion_percentage,
                    'sectionsCount': sections_completed,
                    'hasPersonalDetails': has_personal,
                    'experiences': [{'id': i} for i in range(experiences_count)],
                    'educations': [{'id': i} for i in range(education_count)],
                    'skills': [{'id': i} for i in range(skills_count)],
                    'experiencesCount': experiences_count,
                    'educationCount': education_count,
                    'skillsCount': skills_count
                }
                
                # Add user information if requested
                if include_user and user:
                    resume_data['user'] = {
                        'id': user.id,
                        'username': user.username,
                        'email': user.email,
                        'avatar': build_avatar_url(user.avatar),
                        'status': getattr(user, 'status', 'active'),
                        'role': getattr(user, 'role', 'user')
                    }
                
                resumes_data.append(resume_data)
                
            except Exception as e:
                logger.error(f"Error processing resume {resume.id}: {e}")
                
                # Add minimal resume data
                resume_data = {
                    'id': resume.id,
                    'title': resume.title,
                    'theme': resume.theme or 'Default',
                    'created_at': resume.created_at.isoformat(),
                    'updated_at': resume.updated_at.isoformat(),
                    'user_id': resume.user_id,
                    'completionPercentage': 0,
                    'sectionsCount': 0,
                    'hasPersonalDetails': False,
                    'experiences': [],
                    'educations': [],
                    'skills': [],
                    'experiencesCount': 0,
                    'educationCount': 0,
                    'skillsCount': 0
                }
                
                if include_user and user:
                    resume_data['user'] = {
                        'id': user.id,
                        'username': user.username,
                        'email': user.email,
                        'avatar': build_avatar_url(user.avatar),
                        'status': getattr(user, 'status', 'active'),
                        'role': getattr(user, 'role', 'user')
                    }
                
                resumes_data.append(resume_data)
        
        logger.info(f"Successfully fetched {len(resumes_data)} resumes out of {total} total")
        
        return jsonify({
            'success': True,
            'resumes': resumes_data,
            'total': total,
            'page': page,
            'limit': limit,
            'totalPages': (total + limit - 1) // limit,
            'hasNext': page * limit < total,
            'hasPrev': page > 1
        })
        
    except Exception as e:
        logger.error(f"Error fetching admin resumes: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch resumes',
            'error': str(e),
            'code': 'RESUMES_001'
        }), 500

# ------------------------------------------------------------------
# Resume Analytics Endpoint
# ------------------------------------------------------------------
@admin_bp.route('/resumes/analytics', methods=['GET'])
@jwt_required()
@admin_required
def get_resume_analytics():
    """Get resume analytics data"""
    try:
        time_range = request.args.get('timeRange', 'month')
        
        # Calculate date range
        now = datetime.utcnow()
        
        if time_range == 'week':
            start_date = now - timedelta(days=7)
        elif time_range == 'quarter':
            start_date = now - timedelta(days=90)
        elif time_range == 'year':
            start_date = now - timedelta(days=365)
        else:  # month
            start_date = now - timedelta(days=30)
        
        # Get total resumes
        total_resumes = Resume.query.count()
        
        # Get resumes in time range
        resumes_in_range = Resume.query.filter(
            Resume.created_at >= start_date
        ).all()
        
        # Calculate completed resumes (those with personal details)
        completed_resumes = db.session.query(Resume).join(
            PersonalDetail, Resume.id == PersonalDetail.resume_id
        ).filter(
            Resume.created_at >= start_date,
            PersonalDetail.firstName.isnot(None),
            PersonalDetail.lastName.isnot(None)
        ).count()
        
        # Get popular themes
        theme_counts = db.session.query(
            Resume.theme,
            func.count(Resume.id).label('count')
        ).filter(
            Resume.created_at >= start_date
        ).group_by(Resume.theme).all()
        
        popular_themes = [
            {'theme': theme or 'Default', 'count': count}
            for theme, count in theme_counts
        ]
        
        logger.info(f"Resume analytics fetched for time range: {time_range}")
        
        return jsonify({
            'success': True,
            'analytics': {
                'totalResumes': total_resumes,
                'completedResumes': completed_resumes,
                'avgCompletionTime': 12,  # Placeholder
                'popularThemes': popular_themes,
                'monthlyStats': [],
                'timeRange': time_range
            }
        }), 200
        
    except Exception as e:
        logger.error(f"Error fetching resume analytics: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({
            'success': False,
            'message': 'Failed to fetch analytics',
            'error': str(e)
        }), 500

# ------------------------------------------------------------------
# Request Logging Middleware
# ------------------------------------------------------------------
@admin_bp.before_request
def log_admin_request():
    """Log all admin requests for security auditing"""
    logger.info(f"Admin request: {request.method} {request.path} from {request.remote_addr}")

@admin_bp.after_request
def log_admin_response(response):
    """Log admin responses"""
    logger.info(f"Admin response: {response.status_code} for {request.method} {request.path}")
    return response

# ------------------------------------------------------------------
# Error Handlers
# ------------------------------------------------------------------
@admin_bp.errorhandler(404)
def admin_not_found(error):
    return jsonify({
        'success': False,
        'message': 'Admin endpoint not found',
        'error': 'NOT_FOUND',
        'code': 'ADMIN_404'
    }), 404

@admin_bp.errorhandler(500)
def admin_internal_error(error):
    logger.error(f"Admin internal server error: {error}")
    return jsonify({
        'success': False,
        'message': 'Internal server error in admin module',
        'error': 'INTERNAL_SERVER_ERROR',
        'code': 'ADMIN_500'
    }), 500

# ------------------------------------------------------------------
# Export Data Endpoint (All Types)
# ------------------------------------------------------------------
@admin_bp.route('/export/<data_type>/<format_type>', methods=['GET'])
@jwt_required()
@admin_required
def export_admin_data(data_type, format_type):
    """Export admin data in various formats"""
    try:
        logger.info(f"Exporting {data_type} data in {format_type} format")
        
        if data_type not in ['users', 'resumes', 'skills', 'education', 'experience']:
            return jsonify({
                'success': False,
                'message': f'Unsupported data type: {data_type}',
                'supportedTypes': ['users', 'resumes', 'skills', 'education', 'experience']
            }), 400
        
        if format_type not in ['csv', 'xlsx']:
            return jsonify({
                'success': False,
                'message': f'Unsupported format: {format_type}',
                'supportedFormats': ['csv', 'xlsx']
            }), 400
        
        # Get date filter from query params
        date_cutoff = None
        days = request.args.get('days')
        if days:
            try:
                date_cutoff = datetime.utcnow() - timedelta(days=int(days))
            except ValueError:
                pass
        
        # ------------------------------------------------------------------
        # USERS EXPORT
        # ------------------------------------------------------------------
        if data_type == 'users':
            query = User.query
            if date_cutoff:
                query = query.filter(User.created_at >= date_cutoff)
            
            users = query.order_by(desc(User.created_at)).all()
            
            output = io.StringIO()
            writer = csv.writer(output)
            
            writer.writerow([
                'ID', 'Username', 'Email', 'Status', 'Role', 'Created At', 'Avatar',
                'Resume Count', 'Completed Resumes', 'Last Activity', 'Days Since Join',
                'Blocked At', 'Blocked Reason', 'Last Login'
            ])
            
            for user in users:
                resume_count = Resume.query.filter_by(user_id=user.id).count()
                completed_count = db.session.query(Resume).join(PersonalDetail).filter(
                    and_(
                        Resume.user_id == user.id,
                        PersonalDetail.firstName.isnot(None),
                        PersonalDetail.lastName.isnot(None)
                    )
                ).count()
                
                last_activity = Resume.query.filter_by(user_id=user.id).order_by(desc(Resume.updated_at)).first()
                last_activity_date = last_activity.updated_at if last_activity else user.created_at
                days_since_join = (datetime.utcnow() - user.created_at).days
                
                writer.writerow([
                    user.id, user.username, user.email,
                    getattr(user, 'status', 'active'),
                    getattr(user, 'role', 'user'),
                    user.created_at.isoformat(),
                    user.avatar or '',
                    resume_count, completed_count,
                    last_activity_date.isoformat(),
                    days_since_join,
                    getattr(user, 'blocked_at', '') or '',
                    getattr(user, 'blocked_reason', '') or '',
                    getattr(user, 'last_login', '') or ''
                ])
            
            response = make_response(output.getvalue())
            response.headers['Content-Type'] = 'text/csv; charset=utf-8'
            response.headers['Content-Disposition'] = f'attachment; filename=users_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
            return response
        
        # ------------------------------------------------------------------
        # RESUMES EXPORT
        # ------------------------------------------------------------------
        elif data_type == 'resumes':
            query = db.session.query(Resume, User).join(User, Resume.user_id == User.id)
            if date_cutoff:
                query = query.filter(Resume.created_at >= date_cutoff)
            
            results = query.order_by(desc(Resume.created_at)).all()
            
            output = io.StringIO()
            writer = csv.writer(output)
            
            writer.writerow([
                'Resume ID', 'Title', 'Theme', 'Created At', 'Updated At',
                'User ID', 'Username', 'User Email', 'User Status', 'User Role',
                'Completion %', 'Has Personal', 'Experiences', 'Education', 'Skills'
            ])
            
            for resume, user in results:
                personal_detail = PersonalDetail.query.filter_by(resume_id=resume.id).first()
                has_personal = personal_detail and personal_detail.firstName and personal_detail.lastName
                
                experiences_count = Experience.query.filter_by(resume_id=resume.id).count()
                education_count = Education.query.filter_by(resume_id=resume.id).count()
                skills_count = Skill.query.filter_by(resume_id=resume.id).count()
                
                sections_completed = sum([
                    bool(has_personal), bool(experiences_count > 0), 
                    bool(education_count > 0), bool(skills_count > 0)
                ])
                completion_percentage = round((sections_completed / 4) * 100, 1)
                
                writer.writerow([
                    resume.id, resume.title, resume.theme or 'Default',
                    resume.created_at.isoformat(), resume.updated_at.isoformat(),
                    user.id, user.username, user.email,
                    getattr(user, 'status', 'active'),
                    getattr(user, 'role', 'user'),
                    completion_percentage, has_personal,
                    experiences_count, education_count, skills_count
                ])
            
            response = make_response(output.getvalue())
            response.headers['Content-Type'] = 'text/csv; charset=utf-8'
            response.headers['Content-Disposition'] = f'attachment; filename=resumes_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
            return response
        
        # ------------------------------------------------------------------
        # SKILLS EXPORT
        # ------------------------------------------------------------------
        elif data_type == 'skills':
            skills = db.session.query(Skill, Resume, User).join(
                Resume, Skill.resume_id == Resume.id
            ).join(
                User, Resume.user_id == User.id
            ).all()
            
            output = io.StringIO()
            writer = csv.writer(output)
            
            writer.writerow([
                'Skill ID', 'Skill Name', 'Proficiency', 'Resume ID', 'Resume Title',
                'User ID', 'Username', 'User Email', 'Created At'
            ])
            
            for skill, resume, user in skills:
                writer.writerow([
                    skill.id,
                    skill.name if hasattr(skill, 'name') else '',
                    skill.proficiency if hasattr(skill, 'proficiency') else '',
                    resume.id, resume.title,
                    user.id, user.username, user.email,
                    skill.created_at.isoformat() if hasattr(skill, 'created_at') and skill.created_at else ''
                ])
            
            response = make_response(output.getvalue())
            response.headers['Content-Type'] = 'text/csv; charset=utf-8'
            response.headers['Content-Disposition'] = f'attachment; filename=skills_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
            return response
        
        # ------------------------------------------------------------------
        # EDUCATION EXPORT
        # ------------------------------------------------------------------
        elif data_type == 'education':
            education_records = db.session.query(Education, Resume, User).join(
                Resume, Education.resume_id == Resume.id
            ).join(
                User, Resume.user_id == User.id
            ).all()
            
            output = io.StringIO()
            writer = csv.writer(output)
            
            writer.writerow([
                'Education ID', 'Institution', 'Degree', 'Field of Study', 'Start Date', 'End Date',
                'Grade', 'Resume ID', 'Resume Title', 'User ID', 'Username', 'User Email'
            ])
            
            for education, resume, user in education_records:
                writer.writerow([
                    education.id,
                    education.institution if hasattr(education, 'institution') else '',
                    education.degree if hasattr(education, 'degree') else '',
                    education.fieldOfStudy if hasattr(education, 'fieldOfStudy') else '',
                    education.startDate if hasattr(education, 'startDate') else '',
                    education.endDate if hasattr(education, 'endDate') else '',
                    education.grade if hasattr(education, 'grade') else '',
                    resume.id, resume.title,
                    user.id, user.username, user.email
                ])
            
            response = make_response(output.getvalue())
            response.headers['Content-Type'] = 'text/csv; charset=utf-8'
            response.headers['Content-Disposition'] = f'attachment; filename=education_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
            return response
        
        # ------------------------------------------------------------------
        # EXPERIENCE EXPORT
        # ------------------------------------------------------------------
        elif data_type == 'experience':
            experiences = db.session.query(Experience, Resume, User).join(
                Resume, Experience.resume_id == Resume.id
            ).join(
                User, Resume.user_id == User.id
            ).all()
            
            output = io.StringIO()
            writer = csv.writer(output)
            
            writer.writerow([
                'Experience ID', 'Job Title', 'Company', 'Location', 'Start Date', 'End Date',
                'Current', 'Description', 'Resume ID', 'Resume Title', 'User ID', 'Username', 'User Email'
            ])
            
            for experience, resume, user in experiences:
                writer.writerow([
                    experience.id,
                    experience.jobTitle if hasattr(experience, 'jobTitle') else '',
                    experience.company if hasattr(experience, 'company') else '',
                    experience.location if hasattr(experience, 'location') else '',
                    experience.startDate if hasattr(experience, 'startDate') else '',
                    experience.endDate if hasattr(experience, 'endDate') else '',
                    experience.current if hasattr(experience, 'current') else False,
                    experience.description if hasattr(experience, 'description') else '',
                    resume.id, resume.title,
                    user.id, user.username, user.email
                ])
            
            response = make_response(output.getvalue())
            response.headers['Content-Type'] = 'text/csv; charset=utf-8'
            response.headers['Content-Disposition'] = f'attachment; filename=experience_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
            return response
        
        return jsonify({
            'success': False,
            'message': f'Unsupported combination: {data_type} in {format_type}'
        }), 400
        
    except Exception as e:
        logger.error(f"Error exporting {data_type} data: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({
            'success': False,
            'message': f'Failed to export {data_type} data',
            'error': str(e)
        }), 500

# ------------------------------------------------------------------
# Get Dashboard Stats (for Reports page)
# ------------------------------------------------------------------
@admin_bp.route('/stats', methods=['GET'])
@jwt_required()
@admin_required
def get_admin_stats():
    """Get basic stats for reports dashboard"""
    try:
        total_users = User.query.count()
        total_resumes = Resume.query.count()
        total_skills = Skill.query.count()
        total_education = Education.query.count()
        total_experiences = Experience.query.count()
        
        return jsonify({
            'success': True,
            'stats': {
                'totalUsers': total_users,
                'totalResumes': total_resumes,
                'totalSkills': total_skills,
                'totalEducation': total_education,
                'totalExperiences': total_experiences
            }
        }), 200
        
    except Exception as e:
        logger.error(f"Error fetching admin stats: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({
            'success': False,
            'message': 'Failed to fetch stats',
            'error': str(e)
        }), 500
# ------------------------------------------------------------------
# Template Management
# ------------------------------------------------------------------
@admin_bp.route('/templates', methods=['GET'])
@jwt_required()
@admin_required
def get_templates():
    """Get all available resume templates from database"""
    try:
        templates = Template.query.order_by(Template.is_default.desc(), Template.name).all()
        return jsonify({
            'success': True,
            'templates': [t.to_dict() for t in templates],
            'total': len(templates)
        }), 200
    except Exception as e:
        logger.error(f"Error fetching templates: {str(e)}")
        return jsonify({'success': False, 'message': str(e)}), 500


@admin_bp.route('/templates/stats', methods=['GET'])
@jwt_required()
@admin_required
def get_template_stats():
    """Get template usage statistics"""
    try:
        # ✅ Count actual templates from database
        total_templates = Template.query.count()
        active_templates = Template.query.filter_by(is_active=True).count()
        
        # Get theme distribution
        theme_stats = db.session.query(
            Resume.theme,
            func.count(Resume.id).label('count')
        ).group_by(Resume.theme).all()
        
        total_resumes = Resume.query.count()
        
        template_usage = [
            {
                'theme': theme or 'default',
                'count': count,
                'percentage': round((count / total_resumes * 100), 1) if total_resumes > 0 else 0
            }
            for theme, count in theme_stats
        ]
        
        return jsonify({
            'success': True,
            'stats': {
                'totalTemplates': total_templates,      
                'activeTemplates': active_templates,    
                'totalResumes': total_resumes,
                'templateUsage': template_usage
            }
        }), 200
        
    except Exception as e:
        logger.error(f"Error fetching template stats: {str(e)}")
        return jsonify({
            'success': False,
            'message': 'Failed to fetch template stats',
            'error': str(e)
        }), 500

# ------------------------------------------------------------------
# Template Upload 
# ------------------------------------------------------------------
@admin_bp.route('/templates/upload', methods=['POST'])
@jwt_required()
@admin_required
def upload_template():
    """Upload a new template with JSX file and OPTIONAL preview image"""
    try:
        # Get form data
        name = request.form.get('name', '').strip()
        description = request.form.get('description', '').strip()
        category = request.form.get('category', 'professional')
        
        logger.info(f"📤 Template upload request: name={name}, category={category}")
        
        # Validate required fields
        if not name or not description:
            logger.error("❌ Name or description missing")
            return jsonify({
                'success': False,
                'message': 'Name and description are required'
            }), 400
        
        # Create upload folders if they don't exist
        os.makedirs(UPLOAD_FOLDER, exist_ok=True)
        preview_folder = os.path.join(UPLOAD_FOLDER, 'previews')
        os.makedirs(preview_folder, exist_ok=True)
        
        component_path = None
        preview_url = None
        
        # ✅ Handle JSX/JS file upload (REQUIRED)
        if 'template' in request.files:
            file = request.files['template']
            if file and file.filename and allowed_file(file.filename, ALLOWED_EXTENSIONS):
                filename = secure_filename(f"{name.replace(' ', '_')}_{file.filename}")
                filepath = os.path.join(UPLOAD_FOLDER, filename)
                file.save(filepath)
                component_path = f"templates/{filename}"
                logger.info(f"✅ Template file saved: {filepath}")
            else:
                logger.error("❌ Invalid template file")
                return jsonify({
                    'success': False,
                    'message': 'Invalid template file. Only .jsx and .js files are allowed'
                }), 400
        else:
            logger.error("❌ No template file in request")
            return jsonify({
                'success': False,
                'message': 'Template file is required'
            }), 400
        
        # ✅ Handle preview image upload (OPTIONAL)
        if 'preview' in request.files:
            file = request.files['preview']
            if file and file.filename and allowed_file(file.filename, ALLOWED_IMAGES):
                filename = secure_filename(f"preview_{name.replace(' ', '_')}_{file.filename}")
                filepath = os.path.join(preview_folder, filename)
                file.save(filepath)
                preview_url = f"/uploads/templates/previews/{filename}"
                logger.info(f"✅ Preview image saved: {filepath}")
            else:
                logger.warning("⚠️ Invalid preview file provided, skipping")
        else:
            logger.info("ℹ️ No preview image provided (optional)")
        
        # Create template in database
        new_template = Template(
            name=name,
            description=description,
            category=category,
            component_path=component_path,
            preview_url=preview_url,  # ✅ Can be None
            is_active=True,
            is_default=False
        )
        
        db.session.add(new_template)
        db.session.commit()
        
        logger.info(f"🎉 Template '{name}' created successfully with ID: {new_template.id}")
        
        return jsonify({
            'success': True,
            'message': 'Template uploaded successfully',
            'template': new_template.to_dict()
        }), 201
        
    except Exception as e:
        logger.error(f"❌ Error uploading template: {str(e)}")
        logger.error(traceback.format_exc())
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Error uploading template: {str(e)}'
        }), 500


# ------------------------------------------------------------------
# Get Template Preview (with code)
# ------------------------------------------------------------------
@admin_bp.route('/templates/<int:template_id>/preview', methods=['GET'])
@jwt_required()
@admin_required
def get_template_preview(template_id):
    """Get template code for live preview"""
    try:
        template = Template.query.get_or_404(template_id)
        
        code = None
        # Read the JSX file content
        if template.component_path:
            file_path = os.path.join('uploads', template.component_path)
            if os.path.exists(file_path):
                with open(file_path, 'r', encoding='utf-8') as f:
                    code = f.read()
                logger.info(f"Template code loaded: {file_path}")
        
        return jsonify({
            'success': True,
            'template': template.to_dict(),
            'code': code
        }), 200
        
    except Exception as e:
        logger.error(f"Error fetching template preview: {str(e)}")
        return jsonify({'success': False, 'message': str(e)}), 500

# ------------------------------------------------------------------
# Public Templates (for regular users)
# ------------------------------------------------------------------
@admin_bp.route('/templates/public', methods=['GET'])
def get_public_templates():
    """Get all active templates for users"""
    try:
        templates = Template.query.filter_by(is_active=True).order_by(
            Template.is_default.desc(), 
            Template.name
        ).all()
        
        return jsonify({
            'success': True,
            'templates': [t.to_dict() for t in templates],
            'total': len(templates)
        }), 200
        
    except Exception as e:
        logger.error(f"Error fetching public templates: {str(e)}")
        return jsonify({'success': False, 'message': str(e)}), 500

# ------------------------------------------------------------------
# Delete Template
# ------------------------------------------------------------------
@admin_bp.route('/templates/<int:template_id>', methods=['DELETE'])
@jwt_required()
@admin_required
def delete_template(template_id):
    """Delete a template"""
    try:
        template = Template.query.get_or_404(template_id)
        
        # Don't allow deleting default template
        if template.is_default:
            return jsonify({
                'success': False,
                'message': 'Cannot delete the default template. Set another template as default first.'
            }), 400
        
        template_name = template.name
        
        # Delete associated files
        if template.component_path:
            file_path = os.path.join('uploads', template.component_path)
            if os.path.exists(file_path):
                os.remove(file_path)
                logger.info(f"Deleted template file: {file_path}")
        
        if template.preview_url:
            # Extract filename from URL and delete
            preview_file = template.preview_url.replace('/uploads/', '')
            preview_path = os.path.join('uploads', preview_file)
            if os.path.exists(preview_path):
                os.remove(preview_path)
                logger.info(f"Deleted preview file: {preview_path}")
        
        # Delete from database
        db.session.delete(template)
        db.session.commit()
        
        logger.info(f"Template '{template_name}' deleted successfully")
        
        return jsonify({
            'success': True,
            'message': f'Template "{template_name}" deleted successfully'
        }), 200
        
    except Exception as e:
        logger.error(f"Error deleting template: {str(e)}")
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': 'Failed to delete template',
            'error': str(e)
        }), 500


# ------------------------------------------------------------------
# maintenance mode
# ------------------------------------------------------------------

@admin_bp.route('/settings/maintenance', methods=['GET'])
def get_maintenance_status():
    """Get current maintenance mode status - PUBLIC ENDPOINT (no auth required)"""
    try:
        # In production, store this in database or config file
        # For now, using a simple file-based approach
        import os
        
        maintenance_file = 'maintenance_mode.txt'
        maintenance_mode = False
        
        if os.path.exists(maintenance_file):
            with open(maintenance_file, 'r') as f:
                content = f.read().strip()
                maintenance_mode = content.lower() == 'true'
        
        return jsonify({
            'success': True,
            'maintenanceMode': maintenance_mode,
            'message': 'Maintenance mode active' if maintenance_mode else 'Service operational'
        }), 200
        
    except Exception as e:
        logger.error(f"Error checking maintenance status: {str(e)}")
        return jsonify({
            'success': True,
            'maintenanceMode': False
        }), 200


@admin_bp.route('/settings/maintenance', methods=['PUT'])
@jwt_required()
@admin_required
def update_maintenance_status():
    """Update maintenance mode status - ADMIN ONLY"""
    try:
        data = request.get_json()
        maintenance_mode = data.get('maintenanceMode', False)
        
        # Save to file (in production, use database)
        maintenance_file = 'maintenance_mode.txt'
        with open(maintenance_file, 'w') as f:
            f.write('true' if maintenance_mode else 'false')
        
        logger.info(f"Maintenance mode {'enabled' if maintenance_mode else 'disabled'} by admin")
        
        return jsonify({
            'success': True,
            'maintenanceMode': maintenance_mode,
            'message': f"Maintenance mode {'enabled' if maintenance_mode else 'disabled'} successfully"
        }), 200
        
    except Exception as e:
        logger.error(f"Error updating maintenance status: {str(e)}")
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500
