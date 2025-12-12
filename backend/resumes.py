from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from db import db
from models import Resume, PersonalDetail, Experience, Education, Skill
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

resumes_bp = Blueprint('resumes', __name__)

# ==================== GET ALL RESUMES ====================
@resumes_bp.route('', methods=['GET'])
@jwt_required()
def get_user_resumes():
    try:
        # IMPORTANT: get_jwt_identity() returns string, convert to int
        user_id_str = get_jwt_identity()
        user_id = int(user_id_str) if user_id_str else None
        
        logger.info(f"[GET_RESUMES] Raw user_id from JWT: {user_id_str} (type: {type(user_id_str)})")
        logger.info(f"[GET_RESUMES] Converted user_id: {user_id} (type: {type(user_id)})")
        
        if not user_id:
            logger.error("[GET_RESUMES] No valid user ID found in JWT")
            return jsonify({
                'success': False, 
                'error': 'Invalid user authentication'
            }), 401
        
        # Query resumes for this user
        resumes = Resume.query.filter_by(user_id=user_id).all()
        logger.info(f"[GET_RESUMES] Found {len(resumes)} resumes for user_id {user_id}")
        
        # Debug: Log all resumes in database
        all_resumes = Resume.query.all()
        logger.info(f"[GET_RESUMES] Total resumes in database: {len(all_resumes)}")
        for r in all_resumes:
            logger.info(f"[GET_RESUMES] DB Resume: id={r.id}, user_id={r.user_id}, title='{r.title}'")
        
        # Build response data
        resume_list = []
        for resume in resumes:
            resume_data = {
                'id': resume.id,
                'title': resume.title,
                'created_at': resume.created_at.isoformat() if resume.created_at else None,
                'updated_at': resume.updated_at.isoformat() if resume.updated_at else None,
                'summery': getattr(resume, 'summery', None),
                'theme': resume.theme,
                'theme_color': getattr(resume, 'theme_color', None)
            }
            resume_list.append(resume_data)
            logger.info(f"[GET_RESUMES] Resume data: {resume_data}")
        
        response_data = {
            'success': True,
            'resumes': resume_list,
            'count': len(resume_list),
            'user_id': user_id  # Debug info
        }
        
        logger.info(f"[GET_RESUMES] Sending response: {len(resume_list)} resumes")
        return jsonify(response_data), 200
        
    except ValueError as e:
        logger.error(f"[GET_RESUMES] ValueError (likely user_id conversion): {str(e)}")
        return jsonify({
            'success': False, 
            'error': 'Invalid user ID format'
        }), 400
    except Exception as e:
        logger.error(f"[GET_RESUMES] Unexpected error: {str(e)}")
        logger.exception("Full traceback:")
        return jsonify({
            'success': False, 
            'error': str(e)
        }), 500

# ==================== CREATE NEW RESUME ====================
@resumes_bp.route('', methods=['POST'])
@jwt_required()
def create_resume():
    try:
        data = request.json or {}
        user_id = int(get_jwt_identity())
        
        title = data.get('title', 'Untitled Resume')
        logger.info(f"[CREATE_RESUME] Creating resume '{title}' for user {user_id}")
        
        resume = Resume(
            user_id=user_id,
            title=title,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.session.add(resume)
        db.session.commit()
        
        logger.info(f"[CREATE_RESUME] Created resume with ID: {resume.id}")
        
        return jsonify({
            'success': True,
            'resume': {
                'id': resume.id,
                'title': resume.title,
                'created_at': resume.created_at.isoformat(),
                'updated_at': resume.updated_at.isoformat()
            },
            'message': 'Resume created successfully!'
        }), 201
    except Exception as e:
        logger.error(f"[CREATE_RESUME] Error: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== GET SINGLE RESUME ====================
@resumes_bp.route('/<int:resume_id>', methods=['GET'])
@jwt_required()
def get_resume(resume_id):
    try:
        user_id = int(get_jwt_identity())
        resume = Resume.query.filter_by(id=resume_id, user_id=user_id).first()
        
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
        
        resume_data = {
            'id': resume.id,
            'title': resume.title,
            'summery': getattr(resume, 'summery', None),
            'theme': resume.theme,
            'theme_color': getattr(resume, 'theme_color', None),
            'created_at': resume.created_at.isoformat(),
            'updated_at': resume.updated_at.isoformat() if resume.updated_at else None
        }
        
        # Get personal details
        try:
            personal_details = PersonalDetail.query.filter_by(resume_id=resume_id).first()
            if personal_details:
                resume_data.update({
                    'firstName': personal_details.firstName,
                    'lastName': personal_details.lastName,
                    'jobTitle': personal_details.jobTitle,
                    'address': personal_details.address,
                    'phone': personal_details.phone,
                    'email': personal_details.email
                })
            else:
                resume_data.update({
                    'firstName': '', 'lastName': '', 'jobTitle': '',
                    'address': '', 'phone': '', 'email': ''
                })
        except Exception as e:
            logger.warning(f"Could not fetch personal details: {str(e)}")
            resume_data.update({
                'firstName': '', 'lastName': '', 'jobTitle': '',
                'address': '', 'phone': '', 'email': ''
            })
        
        # Get experiences
        try:
            experiences = Experience.query.filter_by(resume_id=resume_id).all()
            resume_data['Experience'] = [{
                'title': exp.title,
                'companyName': exp.companyName,
                'city': exp.city,
                'state': exp.state,
                'startDate': exp.startDate.isoformat() if exp.startDate else '',
                'endDate': exp.endDate.isoformat() if exp.endDate else '',
                'workSummery': exp.workSummery
            } for exp in experiences]
        except Exception as e:
            logger.warning(f"Could not fetch experiences: {str(e)}")
            resume_data['Experience'] = []
        
        # Get education
        try:
            educations = Education.query.filter_by(resume_id=resume_id).all()
            resume_data['education'] = [{
                'universityName': edu.universityName,
                'degree': edu.degree,
                'major': edu.major,
                'startDate': edu.startDate.isoformat() if edu.startDate else '',
                'endDate': edu.endDate.isoformat() if edu.endDate else '',
                'description': edu.description
            } for edu in educations]
        except Exception as e:
            logger.warning(f"Could not fetch education: {str(e)}")
            resume_data['education'] = []
        
        # Get skills
        try:
            skills = Skill.query.filter_by(resume_id=resume_id).all()
            resume_data['skills'] = [{
                'name': skill.name,
                'rating': skill.rating
            } for skill in skills]
        except Exception as e:
            logger.warning(f"Could not fetch skills: {str(e)}")
            resume_data['skills'] = []
        
        return jsonify({'success': True, 'data': resume_data})
        
    except Exception as e:
        logger.error(f"Error getting resume {resume_id}: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== DELETE RESUME ====================
@resumes_bp.route('/<int:resume_id>', methods=['DELETE'])
@jwt_required()
def delete_resume(resume_id):
    try:
        user_id = int(get_jwt_identity())
        resume = Resume.query.filter_by(id=resume_id, user_id=user_id).first()
        
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
        
        db.session.delete(resume)
        db.session.commit()
        
        logger.info(f"Deleted resume {resume_id} for user {user_id}")
        return jsonify({'success': True, 'message': 'Resume deleted successfully'})
        
    except Exception as e:
        logger.error(f"Error deleting resume: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== UPDATE RESUME (GENERIC) ====================
@resumes_bp.route('/<int:resume_id>', methods=['PUT'])
@jwt_required()
def update_resume_generic(resume_id):
    try:
        data = request.json.get('data', {})
        user_id = int(get_jwt_identity())
        
        resume = Resume.query.filter_by(id=resume_id, user_id=user_id).first()
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
        
        logger.info(f"Generic resume update for {resume_id}: {list(data.keys())}")
        
        # Update resume title if provided
        if 'title' in data:
            resume.title = data['title']
        
        # Handle personal details
        if any(key in data for key in ['firstName', 'lastName', 'jobTitle', 'address', 'phone', 'email']):
            personal_detail = PersonalDetail.query.filter_by(resume_id=resume_id).first()
            if not personal_detail:
                personal_detail = PersonalDetail(resume_id=resume_id)
                db.session.add(personal_detail)
            
            if 'firstName' in data: personal_detail.firstName = data['firstName']
            if 'lastName' in data: personal_detail.lastName = data['lastName']
            if 'jobTitle' in data: personal_detail.jobTitle = data['jobTitle']
            if 'address' in data: personal_detail.address = data['address']
            if 'phone' in data: personal_detail.phone = data['phone']
            if 'email' in data: personal_detail.email = data['email']
        
        # Handle summary
        if 'summery' in data:
            resume.summery = data['summery']
        
        # Handle theme color
        if 'themeColor' in data:
            resume.theme_color = data['themeColor']
        
        # Handle experiences
        if 'Experience' in data:
            Experience.query.filter_by(resume_id=resume_id).delete()
            for exp_data in data['Experience']:
                if exp_data.get('title') and exp_data.get('companyName'):
                    experience = Experience(
                        resume_id=resume_id,
                        title=exp_data.get('title'),
                        companyName=exp_data.get('companyName'),
                        city=exp_data.get('city'),
                        state=exp_data.get('state'),
                        startDate=exp_data.get('startDate') if exp_data.get('startDate') else None,
                        endDate=exp_data.get('endDate') if exp_data.get('endDate') else None,
                        workSummery=exp_data.get('workSummery')
                    )
                    db.session.add(experience)
        
        # Handle education
        if 'education' in data:
            Education.query.filter_by(resume_id=resume_id).delete()
            for edu_data in data['education']:
                if edu_data.get('universityName') and edu_data.get('degree'):
                    education = Education(
                        resume_id=resume_id,
                        universityName=edu_data.get('universityName'),
                        degree=edu_data.get('degree'),
                        major=edu_data.get('major'),
                        startDate=edu_data.get('startDate') if edu_data.get('startDate') else None,
                        endDate=edu_data.get('endDate') if edu_data.get('endDate') else None,
                        description=edu_data.get('description')
                    )
                    db.session.add(education)
        
        # Handle skills
        if 'skills' in data:
            Skill.query.filter_by(resume_id=resume_id).delete()
            for skill_data in data['skills']:
                if skill_data.get('name'):
                    skill = Skill(
                        resume_id=resume_id,
                        name=skill_data.get('name'),
                        rating=skill_data.get('rating', 0)
                    )
                    db.session.add(skill)
        
        # Update the updated_at timestamp
        resume.updated_at = datetime.utcnow()
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Resume updated successfully'})
        
    except Exception as e:
        logger.error(f"Error updating resume: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== UPDATE PERSONAL DETAILS ====================
@resumes_bp.route('/<int:resume_id>/personal-details', methods=['PUT'])
@jwt_required()
def update_personal_details(resume_id):
    try:
        data = request.json
        user_id = int(get_jwt_identity())
        
        resume = Resume.query.filter_by(id=resume_id, user_id=user_id).first()
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
        
        personal_detail = PersonalDetail.query.filter_by(resume_id=resume_id).first()
        if not personal_detail:
            personal_detail = PersonalDetail(resume_id=resume_id)
            db.session.add(personal_detail)
        
        personal_detail.firstName = data.get('firstName')
        personal_detail.lastName = data.get('lastName')
        personal_detail.jobTitle = data.get('jobTitle')
        personal_detail.address = data.get('address')
        personal_detail.phone = data.get('phone')
        personal_detail.email = data.get('email')
        
        # Update resume timestamp
        resume.updated_at = datetime.utcnow()
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Personal details updated successfully'})
        
    except Exception as e:
        logger.error(f"Error updating personal details: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== UPDATE SUMMARY ====================
@resumes_bp.route('/<int:resume_id>/summary', methods=['PUT'])
@jwt_required()
def update_summary(resume_id):
    try:
        data = request.json
        user_id = int(get_jwt_identity())
        resume = Resume.query.filter_by(id=resume_id, user_id=user_id).first()
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
            
        resume.summery = data.get('summery')
        resume.updated_at = datetime.utcnow()
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Summary updated successfully'})
    except Exception as e:
        logger.error(f"Error updating summary: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== UPDATE EXPERIENCES ====================
@resumes_bp.route('/<int:resume_id>/experiences', methods=['PUT'])
@jwt_required()
def update_experiences(resume_id):
    try:
        data = request.json
        experiences_data = data.get('experiences', [])
        user_id = int(get_jwt_identity())
        
        resume = Resume.query.filter_by(id=resume_id, user_id=user_id).first()
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
        
        Experience.query.filter_by(resume_id=resume_id).delete()
        
        for exp_data in experiences_data:
            if exp_data.get('title') and exp_data.get('companyName'):
                experience = Experience(
                    resume_id=resume_id,
                    title=exp_data.get('title'),
                    companyName=exp_data.get('companyName'),
                    city=exp_data.get('city'),
                    state=exp_data.get('state'),
                    startDate=exp_data.get('startDate') if exp_data.get('startDate') else None,
                    endDate=exp_data.get('endDate') if exp_data.get('endDate') else None,
                    workSummery=exp_data.get('workSummery')
                )
                db.session.add(experience)
        
        resume.updated_at = datetime.utcnow()
        db.session.commit()
        return jsonify({'success': True, 'message': 'Experiences updated successfully'})
    except Exception as e:
        logger.error(f"Error updating experiences: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== UPDATE EDUCATION ====================
@resumes_bp.route('/<int:resume_id>/education', methods=['PUT'])
@jwt_required()
def update_education(resume_id):
    try:
        data = request.json
        education_data = data.get('education', [])
        user_id = int(get_jwt_identity())
        
        resume = Resume.query.filter_by(id=resume_id, user_id=user_id).first()
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
        
        Education.query.filter_by(resume_id=resume_id).delete()
        
        for edu_data in education_data:
            if edu_data.get('universityName') and edu_data.get('degree'):
                education = Education(
                    resume_id=resume_id,
                    universityName=edu_data.get('universityName'),
                    degree=edu_data.get('degree'),
                    major=edu_data.get('major'),
                    startDate=edu_data.get('startDate') if edu_data.get('startDate') else None,
                    endDate=edu_data.get('endDate') if edu_data.get('endDate') else None,
                    description=edu_data.get('description')
                )
                db.session.add(education)
        
        resume.updated_at = datetime.utcnow()
        db.session.commit()
        return jsonify({'success': True, 'message': 'Education updated successfully'})
    except Exception as e:
        logger.error(f"Error updating education: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== UPDATE SKILLS ====================
@resumes_bp.route('/<int:resume_id>/skills', methods=['PUT'])
@jwt_required()
def update_skills(resume_id):
    try:
        data = request.json
        skills_data = data.get('skills', [])
        user_id = int(get_jwt_identity())
        
        resume = Resume.query.filter_by(id=resume_id, user_id=user_id).first()
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
        
        Skill.query.filter_by(resume_id=resume_id).delete()
        
        for skill_data in skills_data:
            if skill_data.get('name'):
                skill = Skill(
                    resume_id=resume_id,
                    name=skill_data.get('name'),
                    rating=skill_data.get('rating', 0)
                )
                db.session.add(skill)
        
        resume.updated_at = datetime.utcnow()
        db.session.commit()
        return jsonify({'success': True, 'message': 'Skills updated successfully'})
    except Exception as e:
        logger.error(f"Error updating skills: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== UPDATE THEME COLOR ====================
@resumes_bp.route('/<int:resume_id>/theme', methods=['PUT'])
@jwt_required()
def update_theme_color(resume_id):
    try:
        data = request.json
        user_id = int(get_jwt_identity())
        resume = Resume.query.filter_by(id=resume_id, user_id=user_id).first()
        if not resume:
            return jsonify({'success': False, 'error': 'Resume not found'}), 404
            
        resume.theme_color = data.get('theme_color')
        resume.updated_at = datetime.utcnow()
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Theme color updated successfully'})
    except Exception as e:
        logger.error(f"Error updating theme color: {str(e)}")
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ==================== DEBUG ROUTES (Remove in production) ====================
@resumes_bp.route('/debug/auth', methods=['GET'])
@jwt_required()
def debug_auth():
    try:
        user_id_raw = get_jwt_identity()
        user_id = int(user_id_raw) if user_id_raw else None
        
        # Get all resumes
        all_resumes = Resume.query.all()
        user_resumes = Resume.query.filter_by(user_id=user_id).all() if user_id else []
        
        return jsonify({
            'jwt_identity_raw': user_id_raw,
            'jwt_identity_type': str(type(user_id_raw)),
            'user_id_converted': user_id,
            'total_resumes_in_db': len(all_resumes),
            'user_resumes_count': len(user_resumes),
            'all_resumes': [{
                'id': r.id, 
                'user_id': r.user_id, 
                'user_id_type': str(type(r.user_id)),
                'title': r.title
            } for r in all_resumes],
            'user_resumes': [{
                'id': r.id, 
                'title': r.title,
                'created_at': r.created_at.isoformat()
            } for r in user_resumes]
        })
    except Exception as e:
        return jsonify({'error': str(e), 'traceback': str(e.__traceback__)})

@resumes_bp.route('/debug/test', methods=['GET'])
def debug_test():
    return jsonify({
        'success': True,
        'message': 'API is working',
        'timestamp': datetime.utcnow().isoformat()
    })

@resumes_bp.route('/debug/user-info', methods=['GET'])
@jwt_required()
def debug_user_info():
    try:
        user_id = int(get_jwt_identity())
        total_resumes = Resume.query.filter_by(user_id=user_id).count()
        all_resumes_count = Resume.query.count()
        
        return jsonify({
            'current_user_id': user_id,
            'user_resume_count': total_resumes,
            'total_resumes_in_db': all_resumes_count,
            'user_resumes': [{
                'id': r.id,
                'title': r.title,
                'created_at': r.created_at.isoformat()
            } for r in Resume.query.filter_by(user_id=user_id).all()]
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@resumes_bp.route('/debug/all-resumes', methods=['GET'])
@jwt_required()
def debug_all_resumes():
    try:
        resumes = Resume.query.all()
        return jsonify({
            'total_resumes': len(resumes),
            'resumes': [{
                'id': r.id,
                'user_id': r.user_id,
                'title': r.title,
                'created_at': r.created_at.isoformat()
            } for r in resumes]
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500
