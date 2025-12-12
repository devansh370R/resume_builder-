# File: init_db.py
"""
Initialize database with all tables and seed default data
"""
import os
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from flask import Flask
from db import db, init_db
from models import User, Template, Resume
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def create_app():
    """Create Flask app for database initialization"""
    app = Flask(__name__)
    
    # Database configuration
    db_path = os.path.join(os.path.dirname(__file__), 'resume_builder.db')
    app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_path}'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    init_db(app)
    return app


def create_default_templates():
    """Create default resume templates"""
    logger.info("📝 Creating default templates...")
    
    templates = [
        {
            'name': 'Classic Professional',
            'description': 'A clean, traditional resume template perfect for corporate positions',
            'category': 'professional',
            'is_default': True,
            'is_active': True
        },
        {
            'name': 'Modern Minimalist',
            'description': 'A sleek, contemporary design with a minimalist approach',
            'category': 'modern',
            'is_default': False,
            'is_active': True
        },
        {
            'name': 'Creative Portfolio',
            'description': 'A vibrant, eye-catching template ideal for creative professionals',
            'category': 'creative',
            'is_default': False,
            'is_active': True
        },
        {
            'name': 'Traditional Executive',
            'description': 'A formal, elegant template for executive-level positions',
            'category': 'traditional',
            'is_default': False,
            'is_active': True
        },
        {
            'name': 'Tech Professional',
            'description': 'A modern template designed for technology professionals',
            'category': 'modern',
            'is_default': False,
            'is_active': True
        }
    ]
    
    for template_data in templates:
        template = Template(**template_data)
        db.session.add(template)
        logger.info(f"  ✅ Created template: {template_data['name']}")
    
    db.session.commit()
    logger.info(f"✅ Created {len(templates)} templates successfully")


def create_admin_user():
    """Create default admin user"""
    logger.info("👤 Creating admin user...")
    
    admin = User(
        username='admin',
        email='admin@example.com',
        role='admin',
        status='active'
    )
    admin.set_password('admin123')  # Change this in production!
    
    db.session.add(admin)
    db.session.commit()
    
    logger.info("✅ Admin user created successfully")
    logger.info("   Username: admin")
    logger.info("   Email: admin@example.com")
    logger.info("   Password: admin123")
    logger.info("   ⚠️  CHANGE THE PASSWORD IN PRODUCTION!")


def initialize_database():
    """Initialize database with all tables and seed data"""
    app = create_app()
    
    with app.app_context():
        try:
            logger.info("🚀 Starting database initialization...")
            
            # Drop all existing tables
            logger.info("🗑️  Dropping existing tables...")
            db.drop_all()
            logger.info("✅ Existing tables dropped")
            
            # Create all tables
            logger.info("📋 Creating all tables...")
            db.create_all()
            logger.info("✅ All tables created successfully")
            
            # Seed default data
            logger.info("\n📊 Seeding default data...")
            create_default_templates()
            create_admin_user()
            
            # Verify creation
            logger.info("\n🔍 Verifying database initialization...")
            template_count = Template.query.count()
            user_count = User.query.count()
            
            logger.info(f"   Templates: {template_count}")
            logger.info(f"   Users: {user_count}")
            
            logger.info("\n🎉 Database initialized successfully!")
            logger.info("\n📝 Database Structure:")
            logger.info("   - users (with status and role management)")
            logger.info("   - templates (resume templates)")
            logger.info("   - resumes (user resumes with template_id)")
            logger.info("   - personal_details")
            logger.info("   - experiences")
            logger.info("   - educations")
            logger.info("   - skills")
            logger.info("   - resume_sections")
            logger.info("   - ai_suggestions")
            
            logger.info("\n🔐 Login Credentials:")
            logger.info("   Admin: admin@example.com / admin123")
            
        except Exception as e:
            logger.error(f"❌ Database initialization failed: {str(e)}")
            import traceback
            logger.error(traceback.format_exc())
            raise e


if __name__ == "__main__":
    try:
        # Confirm before deleting database
        print("⚠️  WARNING: This will DELETE the existing database and create a new one!")
        response = input("Do you want to continue? (yes/no): ")
        
        if response.lower() in ['yes', 'y']:
            initialize_database()
            print("\n✅ Database initialization completed successfully!")
            print("\nYou can now start your Flask application.")
        else:
            print("❌ Database initialization cancelled.")
            sys.exit(0)
            
    except Exception as e:
        print(f"\n❌ Initialization failed: {e}")
        sys.exit(1)
