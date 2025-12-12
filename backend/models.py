# File: models.py
from datetime import datetime
from db import db
from werkzeug.security import generate_password_hash, check_password_hash
import logging

logger = logging.getLogger(__name__)


class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    avatar = db.Column(db.String(255), nullable=True, default=None)
    
    # Status and Role Management
    status = db.Column(db.Enum('active', 'inactive', 'blocked', name='user_status'), 
                      nullable=False, default='active', index=True)
    role = db.Column(db.Enum('admin', 'user', name='user_role'), 
                    nullable=False, default='user', index=True)
    
    # Additional tracking fields
    blocked_at = db.Column(db.DateTime, nullable=True)
    blocked_reason = db.Column(db.String(255), nullable=True)
    last_login = db.Column(db.DateTime, nullable=True)
    
    # Relationships
    resumes = db.relationship('Resume', backref='user', lazy=True)
    
    def __repr__(self):
        return f'<User {self.username} ({self.role}, {self.status})>'
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
        logger.debug(f"Password set for user {self.email}")
        
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    @property
    def is_active(self):
        return self.status == 'active'
    
    @property
    def is_blocked(self):
        return self.status == 'blocked'
    
    @property
    def is_admin(self):
        return self.role == 'admin'
    
    def activate(self):
        self.status = 'active'
        logger.info(f"User {self.username} activated")
    
    def deactivate(self):
        self.status = 'inactive'
        logger.info(f"User {self.username} deactivated")
    
    def block(self, reason=None):
        self.status = 'blocked'
        self.blocked_at = datetime.utcnow()
        self.blocked_reason = reason
        logger.info(f"User {self.username} blocked. Reason: {reason}")
    
    def unblock(self):
        self.status = 'active'
        self.blocked_at = None
        self.blocked_reason = None
        logger.info(f"User {self.username} unblocked")
    
    def make_admin(self):
        self.role = 'admin'
        logger.info(f"User {self.username} granted admin privileges")
    
    def make_user(self):
        self.role = 'user'
        logger.info(f"User {self.username} admin privileges revoked")
    
    def update_last_login(self):
        self.last_login = datetime.utcnow()
    
    def can_login(self):
        return self.status == 'active'
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'status': self.status,
            'role': self.role,
            'created_at': self.created_at.isoformat(),
            'last_login': self.last_login.isoformat() if self.last_login else None,
            'blocked_at': self.blocked_at.isoformat() if self.blocked_at else None,
            'blocked_reason': self.blocked_reason,
            'avatar': self.avatar,
            'is_active': self.is_active,
            'is_blocked': self.is_blocked,
            'is_admin': self.is_admin
        }


class Template(db.Model):
    __tablename__ = 'templates'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False, unique=True)
    description = db.Column(db.Text, nullable=True)
    category = db.Column(db.String(50), nullable=False, default='professional')
    
    # Template file information
    component_path = db.Column(db.String(255), nullable=True)
    preview_url = db.Column(db.String(255), nullable=True)
    
    # Status and usage tracking
    is_active = db.Column(db.Boolean, default=True, nullable=False, index=True)
    is_default = db.Column(db.Boolean, default=False, nullable=False)
    usage_count = db.Column(db.Integer, default=0, nullable=False)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    resumes = db.relationship('Resume', backref='template', lazy=True)
    
    def __repr__(self):
        return f'<Template {self.name} ({self.category})>'
    
    def increment_usage(self):
        self.usage_count += 1
        logger.info(f"Template {self.name} usage count: {self.usage_count}")
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'category': self.category,
            'componentPath': self.component_path,
            'preview': self.preview_url,
            'previewUrl': self.preview_url,
            'isActive': self.is_active,
            'isDefault': self.is_default,
            'usageCount': self.usage_count,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }


class Resume(db.Model):
    __tablename__ = 'resumes'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    template_id = db.Column(db.Integer, db.ForeignKey('templates.id'), nullable=True, index=True)
    title = db.Column(db.String(120), nullable=False)
    summary = db.Column(db.Text, nullable=True)
    summery = db.Column(db.Text, nullable=True)
    theme = db.Column(db.String(50), nullable=True)
    theme_color = db.Column(db.String(20), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    sections = db.relationship('ResumeSection', backref='resume', lazy=True, order_by='ResumeSection.position')
    ai_suggestions = db.relationship('AISuggestion', backref='resume', lazy=True)
    personal_details = db.relationship('PersonalDetail', backref='resume', uselist=False, lazy=True, cascade='all, delete-orphan')
    experiences = db.relationship('Experience', backref='resume', lazy=True, order_by='Experience.startDate.desc()', cascade='all, delete-orphan')
    educations = db.relationship('Education', backref='resume', lazy=True, order_by='Education.endDate.desc()', cascade='all, delete-orphan')
    skills = db.relationship('Skill', backref='resume', lazy=True, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Resume {self.title} (User #{self.user_id})>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'template_id': self.template_id,
            'title': self.title,
            'summary': self.summary or self.summery,
            'theme': self.theme,
            'theme_color': self.theme_color,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
        }


class PersonalDetail(db.Model):
    __tablename__ = 'personal_details'
    
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False, unique=True, index=True)
    
    firstName = db.Column(db.String(100), nullable=True)
    lastName = db.Column(db.String(100), nullable=True)
    jobTitle = db.Column(db.String(120), nullable=True)
    address = db.Column(db.String(255), nullable=True)
    phone = db.Column(db.String(20), nullable=True)
    email = db.Column(db.String(120), nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<PersonalDetail {self.firstName} {self.lastName} (Resume #{self.resume_id})>'


class Experience(db.Model):
    __tablename__ = 'experiences'
    
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False, index=True)
    
    title = db.Column(db.String(120), nullable=True)
    companyName = db.Column(db.String(120), nullable=True)
    city = db.Column(db.String(100), nullable=True)
    state = db.Column(db.String(100), nullable=True)
    startDate = db.Column(db.Date, nullable=True)
    endDate = db.Column(db.Date, nullable=True)
    workSummery = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<Experience {self.title} at {self.companyName} (Resume #{self.resume_id})>'


class Education(db.Model):
    __tablename__ = 'educations'
    
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False, index=True)
    
    universityName = db.Column(db.String(150), nullable=True)
    degree = db.Column(db.String(100), nullable=True)
    major = db.Column(db.String(100), nullable=True)
    startDate = db.Column(db.Date, nullable=True)
    endDate = db.Column(db.Date, nullable=True)
    description = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<Education {self.degree} in {self.major} at {self.universityName} (Resume #{self.resume_id})>'


class Skill(db.Model):
    __tablename__ = 'skills'
    
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False, index=True)
    
    name = db.Column(db.String(100), nullable=True)
    rating = db.Column(db.Integer, nullable=False, default=0)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<Skill {self.name} ({self.rating}/5) (Resume #{self.resume_id})>'


class ResumeSection(db.Model):
    __tablename__ = 'resume_sections'
    
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False, index=True)
    section_type = db.Column(db.String(50), nullable=False)
    content = db.Column(db.Text, nullable=True)
    position = db.Column(db.Integer, nullable=False)
    
    def __repr__(self):
        return f'<ResumeSection {self.section_type} (Resume #{self.resume_id})>'


class AISuggestion(db.Model):
    __tablename__ = 'ai_suggestions'
    
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False, index=True)
    suggestion_text = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<AISuggestion for Resume #{self.resume_id}>'
