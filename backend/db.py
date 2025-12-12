# File: db.py
import logging
import traceback
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from flask_migrate import Migrate

# Initialize logger
logger = logging.getLogger(__name__)

# SQLAlchemy instance
db = SQLAlchemy()

# Migrate instance
migrate = Migrate()

def init_db(app):
    try:
        # Initialize SQLAlchemy with the Flask app
        db.init_app(app)

        # Bind Migrate with app + db
        migrate.init_app(app, db)

        with app.app_context():
            # ✅ IMPORT ALL MODELS - This is critical!
            from models import (
                User, 
                Template,          # NEW - Must import!
                Resume, 
                PersonalDetail, 
                Experience, 
                Education, 
                Skill, 
                ResumeSection, 
                AISuggestion
            )

            # Create tables
            db.create_all()
            logger.info("✅ Database connected and tables created successfully.")

            # Log table names
            table_names = db.metadata.tables.keys()
            logger.info(f"📊 Created tables: {', '.join(table_names)}")

    except OperationalError as e:
        logger.error("❌ Database connection failed!")
        logger.error(f"Error: {str(e)}")
        logger.error(traceback.format_exc())
        raise
    except ImportError as e:
        logger.error("❌ Failed to import models!")
        logger.error(f"Error: {str(e)}")
        logger.error(traceback.format_exc())
        raise
    except SQLAlchemyError as e:
        logger.error("❌ Database operation failed!")
        logger.error(f"Error: {str(e)}")
        logger.error(traceback.format_exc())
        raise
    except Exception as e:
        logger.error("❌ Unexpected error initializing the database")
        logger.error(f"Error: {str(e)}")
        logger.error(traceback.format_exc())
        raise
