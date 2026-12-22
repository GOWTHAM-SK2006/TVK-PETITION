# TVK Makkal Sevai — Enterprise Petition & Grievance Management System

A production-ready, full-stack, bilingual (**English & Tamil**) Petition & Grievance Management System built exclusively with:

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Lucide React, React Hook Form, Zod, Recharts, Axios
- **Backend:** Python FastAPI (single modular monolith), SQLAlchemy ORM, Pydantic v2, RBAC middleware
- **Database:** Supabase PostgreSQL (25 normalized tables + immutable audit triggers + RLS policies)
- **Authentication:** Supabase Auth JWT verification + FastAPI server-side RBAC (never trusts frontend roles)
- **Storage:** Private Supabase Storage bucket (`petition-documents`) with short-lived signed URLs
- **Deployment:** Vercel (Frontend) · Railway or Render (Backend) · Supabase (DB + Storage)

> **Important Business Rule:** Citizens do **NOT** self-register or submit petitions directly. Authorized staff register physical citizen letters, upload scanned originals, and manage the entire lifecycle through final verification and resolution.

---

## Brand Identity & Official Flag Placement

Official colour tokens configured in `frontend/tailwind.config.ts`:
- Primary Red: `#A90000`
- Secondary Golden Yellow: `#FFC400`
- White Surface: `#FFFFFF`
- Warm White Background: `#F7F5F0`
- Text: `#333333`

Place the **official, unmodified TVK party flag** at `frontend/public/tvk-flag.png`. No unofficial or altered political emblem is generated.

---

## Quick Start (Local Development)

### 1. Install prerequisites (if not installed)
```powershell
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.12
```

### 2. Backend (FastAPI)
```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Edit .env (set DATABASE_URL to Supabase PostgreSQL, or leave sqlite:///./tvk_dev.db for instant local testing)
uvicorn app.main:app --reload --port 8000
```
API docs (dev only): `http://localhost:8000/api/docs`

### 3. Frontend (Next.js)
```powershell
cd frontend
npm install
copy .env.example .env.local
# Confirm NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
npm run dev
```
Portal URL: `http://localhost:3000`

### 4. Demo Accounts (Only when `DEMO_MODE=true` in non-production)
All demo records are clearly tagged with `[DEMO]`:
- **Super Admin:** `admin@tvkmakkalsevai.local` / `ChangeMe@2026!`
- **Minister / Dept Head:** `minister.demo@tvkmakkalsevai.local` / `Demo@2026!`
- **District Coordinator:** `coordinator.demo@tvkmakkalsevai.local` / `Demo@2026!`
- **Party Member:** `member.demo@tvkmakkalsevai.local` / `Demo@2026!`
- **Department Officer:** `officer.demo@tvkmakkalsevai.local` / `Demo@2026!`

> **Production Warning:** Set `ENVIRONMENT=production` and `DEMO_MODE=false`. Demo seeding and the role switcher are strictly disabled server-side in production.

---

## Repository Structure

```
TVK- Petition/
├── supabase/                # FULL_SUPABASE_SETUP.sql + migrations (001, 002, 003)
├── backend/                 # Modular FastAPI monolith + Railway Dockerfile & railway.json
├── frontend/                # Next.js 14 standalone + Railway Dockerfile, railway.json & vercel.json
└── docs/                    # RAILWAY_SUPABASE_SETUP.md, API docs & Deployment guide
```

> **Deploying to Railway + Supabase?** Follow [docs/RAILWAY_SUPABASE_SETUP.md](docs/RAILWAY_SUPABASE_SETUP.md) step by step.
