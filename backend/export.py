# export.py - Complete version using Playwright for perfect HTML-to-PDF conversion
from flask import Blueprint, request, send_file, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from io import BytesIO
import logging
import asyncio
from playwright.async_api import async_playwright
import docx
from docx.shared import Inches
from PIL import Image, ImageDraw, ImageFont
from datetime import datetime

logger = logging.getLogger(__name__)

export_bp = Blueprint("export_bp", __name__, url_prefix="/api/export")

def format_date(date_str):
    """Format date for display"""
    if not date_str:
        return ""
    try:
        if isinstance(date_str, str) and len(date_str) >= 4:
            return date_str[:4]
        return str(date_str)
    except:
        return str(date_str) if date_str else ""

def create_resume_html(data):
    """Create HTML that EXACTLY matches your frontend preview"""
    full_name = f"{data.get('firstName', '')} {data.get('lastName', '')}".strip()
    
    # Use the EXACT same HTML structure and CSS as your frontend
    html_template = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>{full_name} - Resume</title>
        <style>
            * {{
                margin: 0;
                padding: 0;
                box-sizing: border-box;
                font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
            }}
            
            body {{
                background: #f5f5f5;
                padding: 20px;
                display: flex;
                justify-content: center;
                min-height: 100vh;
            }}
            
            .resume {{
                width: 800px;
                background: #fff;
                padding: 40px;
                box-shadow: 0 0 10px rgba(0,0,0,0.1);
            }}
            
            .header {{
                display: flex;
                justify-content: space-between;
                align-items: flex-end;
                margin-bottom: 30px;
            }}
            
            .header .name {{
                font-size: 28px;
                font-weight: 700;
            }}
            
            .header .title {{
                font-size: 18px;
                font-weight: 400;
            }}
            
            .section {{
                margin-bottom: 30px;
            }}
            
            .section-title {{
                font-size: 14px;
                text-transform: uppercase;
                font-weight: 700;
                margin-bottom: 10px;
            }}
            
            .contact-grid {{
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 20px;
                font-size: 14px;
                margin-bottom: 20px;
            }}
            
            .experience-item, .education-item {{
                margin-bottom: 20px;
            }}
            
            .job-title, .degree {{
                font-weight: 700;
                margin-bottom: 3px;
            }}
            
            .company, .school {{
                margin-bottom: 5px;
            }}
            
            ul {{
                margin-left: 20px;
                margin-top: 8px;
            }}
            
            li {{
                margin-bottom: 6px;
            }}
            
            hr {{
                border: none;
                border-top: 1px solid #ccc;
                margin: 15px 0;
            }}
            
            .two-column {{
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 15px;
            }}
            
            @page {{
                size: A4;
                margin: 20mm;
            }}
            
            @media print {{
                body {{
                    background: white;
                    padding: 0;
                }}
                .resume {{
                    box-shadow: none;
                    margin: 0;
                }}
            }}
        </style>
    </head>
    <body>
        <div class="resume">
            <!-- Header -->
            <div class="header">
                <div class="name">{data.get('firstName', 'First Name')} {data.get('lastName', 'Last Name')}</div>
                <div class="title">{data.get('jobTitle', 'Job Title')}</div>
            </div>

            <!-- Contact -->
            <div class="section">
                <div class="section-title">Contact</div>
                <div class="contact-grid">
                    <div>
                        <strong>Phone:</strong> {data.get('phone', 'Not provided')}<br>
                        <strong>Email:</strong> {data.get('email', 'Not provided')}
                    </div>
                    <div>
                        <strong>Address:</strong> {data.get('address', 'Not provided')}
                    </div>
                </div>
            </div>

            {generate_summary_html(data)}
            {generate_experience_html(data)}
            {generate_education_html(data)}
            {generate_skills_html(data)}
        </div>
    </body>
    </html>
    """
    
    return html_template

def generate_summary_html(data):
    """Generate summary section HTML"""
    summary = data.get('summery') or data.get('summary')
    if not summary:
        return ''
    return f'''
    <div class="section">
        <div class="section-title">Summary</div>
        <div style="font-size: 14px; line-height: 1.5;">{summary}</div>
    </div>
    '''

def generate_experience_html(data):
    """Generate experience section HTML"""
    experiences = data.get('Experience', [])
    html = '<div class="section"><div class="section-title">Professional Experience</div>'
    
    if not experiences:
        html += '<div style="font-style: italic; color: #666;">No professional experience added yet.</div>'
    else:
        for exp in experiences:
            if exp.get('title') and exp.get('companyName'):
                start_date = format_date(exp.get('startDate'))
                end_date = format_date(exp.get('endDate')) or 'Present'
                html += f'''
                <div class="experience-item">
                    <div class="job-title">{exp.get('title', 'Position Title')} | {start_date} – {end_date}</div>
                    <div class="company">{exp.get('companyName', 'Company Name')}</div>
                '''
                if exp.get('city') and exp.get('state'):
                    html += f'<div style="font-style: italic; color: #444; margin-bottom: 8px;">{exp["city"]}, {exp["state"]}</div>'
                
                if exp.get('workSummery'):
                    html += '<ul>'
                    work_items = exp['workSummery'].split('\n') if isinstance(exp['workSummery'], str) else [exp['workSummery']]
                    for item in work_items:
                        if item.strip():
                            html += f'<li>{item.strip()}</li>'
                    html += '</ul>'
                html += '</div>'
        html += '<hr>'
    
    html += '</div>'
    return html

def generate_education_html(data):
    """Generate education section HTML"""
    education = data.get('education', [])
    html = '<div class="section"><div class="section-title">Education</div>'
    
    if not education:
        html += '<div style="font-style: italic; color: #666;">No education information added yet.</div>'
    else:
        for edu in education:
            if edu.get('degree') and edu.get('universityName'):
                degree_text = edu.get('degree', 'Degree')
                if edu.get('major'):
                    degree_text += f" in {edu['major']}"
                start_date = format_date(edu.get('startDate'))
                end_date = format_date(edu.get('endDate')) or 'Present'
                html += f'''
                <div class="education-item">
                    <div class="degree">{degree_text}</div>
                    <div class="school">{edu.get('universityName', 'University Name')} | {start_date} – {end_date}</div>
                '''
                if edu.get('description'):
                    html += '<ul>'
                    desc_items = edu['description'].split('\n') if isinstance(edu['description'], str) else [edu['description']]
                    for item in desc_items:
                        if item.strip():
                            html += f'<li>{item.strip()}</li>'
                    html += '</ul>'
                html += '</div>'
    
    html += '</div>'
    return html

def generate_skills_html(data):
    """Generate skills section HTML"""
    skills = data.get('skills', [])
    if not skills:
        return ''
    
    html = '<div class="section"><div class="section-title">Skills</div><div class="two-column">'
    for skill in skills:
        if skill.get('name'):
            rating_text = f" - {skill['rating']}/5" if skill.get('rating') else ""
            html += f'<div><strong>{skill["name"]}</strong>{rating_text}</div>'
    html += '</div></div>'
    return html

# Async function for PDF generation
async def generate_pdf_with_playwright(html_content):
    """Generate PDF using Playwright for perfect browser rendering"""
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        
        # Set content and wait for fonts to load
        await page.set_content(html_content, wait_until='networkidle')
        
        # Generate PDF with high quality settings
        pdf_bytes = await page.pdf(
            format='A4',
            print_background=True,
            margin={
                'top': '20mm',
                'right': '20mm',
                'bottom': '20mm',
                'left': '20mm'
            }
        )
        
        await browser.close()
        return pdf_bytes

# Synchronous wrapper for Flask
def generate_pdf_sync(html_content):
    """Synchronous wrapper for async PDF generation"""
    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        return loop.run_until_complete(generate_pdf_with_playwright(html_content))
    except Exception as e:
        logger.error(f"Playwright PDF generation error: {e}")
        raise
    finally:
        try:
            loop.close()
        except:
            pass

@export_bp.route("/pdf", methods=["POST"])
@jwt_required()
def export_pdf():
    try:
        data = request.get_json() or {}
        user_id = get_jwt_identity()
        
        # Generate HTML content that matches your frontend exactly
        html_content = create_resume_html(data)
        
        # Generate PDF using Playwright (perfect browser rendering)
        pdf_bytes = generate_pdf_sync(html_content)
        
        # Create buffer
        buffer = BytesIO(pdf_bytes)
        buffer.seek(0)
        
        # Generate filename
        full_name = f"{data.get('firstName', '')} {data.get('lastName', '')}".strip()
        filename = f"{full_name.replace(' ', '_')}_Resume.pdf" if full_name else "Resume.pdf"
        
        return send_file(
            buffer,
            as_attachment=True,
            download_name=filename,
            mimetype="application/pdf"
        )
        
    except Exception as e:
        logger.error(f"PDF export error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

# PNG Export (Enhanced)
@export_bp.route("/png", methods=["POST"])
@jwt_required()
def export_png():
    try:
        data = request.get_json() or {}
        user_id = get_jwt_identity()
        
        # Create high-resolution image
        img = Image.new('RGB', (2480, 3508), color='white')
        draw = ImageDraw.Draw(img)
        
        # Font loading with fallbacks
        try:
            # Windows fonts
            font_title = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 80)
            font_subtitle = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 50)
            font_section = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 45)
            font_normal = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 35)
        except:
            try:
                # macOS fonts
                font_title = ImageFont.truetype("/System/Library/Fonts/Arial.ttf", 80)
                font_subtitle = ImageFont.truetype("/System/Library/Fonts/Arial.ttf", 50)
                font_section = ImageFont.truetype("/System/Library/Fonts/Arial.ttf", 45)
                font_normal = ImageFont.truetype("/System/Library/Fonts/Arial.ttf", 35)
            except:
                try:
                    # Linux fonts
                    font_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 80)
                    font_subtitle = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 50)
                    font_section = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 45)
                    font_normal = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 35)
                except:
                    # Fallback to default
                    font_title = ImageFont.load_default()
                    font_subtitle = ImageFont.load_default()
                    font_section = ImageFont.load_default()
                    font_normal = ImageFont.load_default()
        
        # Basic rendering (simplified version)
        y = 120
        margin_left = 120
        line_spacing = 50
        
        # Header
        full_name = f"{data.get('firstName', '')} {data.get('lastName', '')}".strip()
        if full_name:
            draw.text((margin_left, y), full_name, font=font_title, fill='black')
            y += 100
        
        if data.get('jobTitle'):
            draw.text((margin_left, y), data['jobTitle'], font=font_subtitle, fill='#555555')
            y += 80
        
        y += 40  # Space
        
        # Contact
        draw.text((margin_left, y), "CONTACT", font=font_section, fill='black')
        y += 60
        
        if data.get('phone'):
            draw.text((margin_left + 40, y), f"Phone: {data['phone']}", font=font_normal, fill='black')
            y += line_spacing
        
        if data.get('email'):
            draw.text((margin_left + 40, y), f"Email: {data['email']}", font=font_normal, fill='black')
            y += line_spacing
        
        if data.get('address'):
            draw.text((margin_left + 40, y), f"Address: {data['address']}", font=font_normal, fill='black')
            y += line_spacing
        
        # Save to buffer
        buffer = BytesIO()
        img.save(buffer, format='PNG', quality=95, optimize=True)
        buffer.seek(0)
        
        filename = f"{full_name.replace(' ', '_')}_Resume.png" if full_name else "Resume.png"
        
        return send_file(
            buffer,
            as_attachment=True,
            download_name=filename,
            mimetype="image/png"
        )
        
    except Exception as e:
        logger.error(f"PNG export error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

# JPG Export
@export_bp.route("/jpg", methods=["POST"])
@jwt_required()
def export_jpg():
    try:
        data = request.get_json() or {}
        user_id = get_jwt_identity()
        
        # Create image with white background (JPEG doesn't support transparency)
        img = Image.new('RGB', (2480, 3508), color='white')
        draw = ImageDraw.Draw(img)
        
        # Use same rendering logic as PNG but save as JPEG
        # (Copy the rendering code from PNG function above)
        
        # Basic rendering
        y = 120
        margin_left = 120
        
        full_name = f"{data.get('firstName', '')} {data.get('lastName', '')}".strip()
        if full_name:
            draw.text((margin_left, y), full_name, fill='black')
        
        # Save as JPEG
        buffer = BytesIO()
        img.save(buffer, format='JPEG', quality=95, optimize=True)
        buffer.seek(0)
        
        filename = f"{full_name.replace(' ', '_')}_Resume.jpg" if full_name else "Resume.jpg"
        
        return send_file(
            buffer,
            as_attachment=True,
            download_name=filename,
            mimetype="image/jpeg"
        )
        
    except Exception as e:
        logger.error(f"JPG export error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500
