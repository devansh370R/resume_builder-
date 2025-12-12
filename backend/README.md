# AI Resume Builder

A full-stack **AI-powered resume builder** with local authentication and MySQL database.   
Frontend is built in **React (Vite + Bootstrap 5)**, backend is built in **Flask**.

---

## 🚀 Features
- Local authentication (email/password, no external services)
- Resume creation & real-time live preview
- AI-based resume content suggestions (OpenAI API)
- Export to PDF/Word
- MySQL database storage

---

## 🛠 Tech Stack

### Frontend
- React.js (Vite)
- Bootstrap 5
- HTML5, CSS3, JavaScript

### Backend
- Flask (Python)
- Flask-JWT-Extended (JWT Auth)
- Flask-SQLAlchemy (ORM)
- MySQL (via PyMySQL)
- OpenAI API integration
- `reportlab` and `python-docx` for exports

---

## 📦 Installation

### 1️⃣ Clone the Repository
git clone https://github.com/YOUR_USERNAME/AI-Resume-Builder.git
cd AI-Resume-Builder

text

### 2️⃣ Backend Setup
cd backend
python -m venv .venv

Activate:
Windows:
.venv\Scripts\activate

Install dependencies:
pip install -r requirements.txt

deactivate

Mac/Linux:
source .venv/bin/activate

if not run 
python -m pip install -r requirements.txt

text

Copy `.env.example` to `.env` and update values:
SECRET_KEY=change-me
JWT_SECRET_KEY=change-jwt-secret
DATABASE_URL=mysql+pymysql://USER:PASS@localhost:3306/resume_builder
CORS_ORIGINS=http://localhost:5173

OPENAI_API_KEY=

text

Initialize database:
flask db init
flask db migrate -m "init"
flask db upgrade

text

Run the backend:
python app.py

Runs at http://localhost:5001
text

---

### 3️⃣ Frontend Setup
cd ../frontend
npm install

text

(Optional) Create `.env.local`:
VITE_API_BASE_URL=http://localhost:5001/api

text

Run the dev server:
npm run dev

Runs at http://localhost:5173
text

---

## 🔑 Authentication

- **Tokens**: Access + Refresh on login/register  
- **Identity**: Backend issues tokens with string `sub` for compatibility  
- **Refresh Flow**: Frontend automatically calls `/auth/refresh` when access token expires

**Auth Endpoints:**
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET  /api/auth/verify` _(access token required)_
- `POST /api/auth/refresh` _(refresh token required)_
- `GET  /api/auth/me` _(access token required)_

---

## 🧹 Preparing to Share the Project

Before zipping:
rm -rf backend/.venv
rm -rf frontend/node_modules
rm -rf **/pycache .vite .vite-temp

text

Your friend reinstalls with:
Backend
pip install -r requirements.txt

Frontend
npm install

text

---

## 🐞 Troubleshooting

**ERR_CONNECTION_REFUSED**
- Backend not running or wrong port — confirm `http://localhost:5001` is active

**401 Unauthorized**
- Access token expired or missing — frontend will refresh if refresh token is valid

**Subject must be a string**
- Old tokens — clear localStorage, log in again  
- Backend code ensures `identity=str(user.id)` with `@jwt.user_identity_loader`

---

## 📄 License
MIT (or your desired license)









## importent

DROP DATABASE resume_builder;
CREATE DATABASE resume_builder;

Set-Location "E:\dummy pro\backend"
$env:FLASK_APP = "app.py"
flask db init
flask db migrate -m "initial migration"
flask db upgrade


github update vertion controll
git add .
git commit -m "Updated some files"
git push
