# Production Deployment Guide — TVK Makkal Sevai

## 1. Supabase (Database + Auth + Private Storage)
1. Create a new Supabase project.
2. Run SQL migrations in order via **SQL Editor** or Supabase CLI (`supabase db push`):
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - *(Optional for staging only)* `supabase/migrations/003_seed_demo_data.sql`
3. Confirm the Storage bucket `petition-documents` is marked **Private** (`public = false`).
4. Collect:
   - Project URL (`SUPABASE_URL`)
   - Anon Key (`SUPABASE_ANON_KEY`) — safe for frontend
   - Service Role Key (`SUPABASE_SERVICE_ROLE_KEY`) — **BACKEND ONLY, NEVER in frontend!**
   - JWT Secret (`SUPABASE_JWT_SECRET`)
   - Direct/Pooled Postgres URI (`DATABASE_URL`)

## 2. Backend Deployment (Railway or Render)
- **Root directory:** `backend`
- **Railway:** Uses `backend/railway.json` + `backend/Dockerfile` automatically.
- **Render:** Uses `backend/render.yaml` blueprint automatically.
- Required production environment variables:
  - `ENVIRONMENT=production`
  - `DEMO_MODE=false`
  - `DATABASE_URL=...`
  - `SUPABASE_URL=...`
  - `SUPABASE_SERVICE_ROLE_KEY=...`
  - `SUPABASE_JWT_SECRET=...`
  - `JWT_SECRET_KEY=<64-char random secret>`
  - `CORS_ORIGINS=https://your-production-domain.vercel.app`
  - `BOOTSTRAP_ADMIN_EMAIL=<verified admin email>`
  - `BOOTSTRAP_ADMIN_PASSWORD=<strong password>`
- Verify health check: `GET https://<api-host>/api/v1/health`

## 3. Frontend Deployment (Vercel)
- **Root directory:** `frontend`
- Uses `frontend/vercel.json` security headers.
- Environment variables:
  - `NEXT_PUBLIC_API_URL=https://<api-host>/api/v1`
  - `NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>`
- Place the official TVK flag image at `frontend/public/tvk-flag.png` before deploying.

## 4. Backup & Restore
- **Automated:** Enable Supabase daily backups / Point-in-Time Recovery (PITR).
- **Manual logical dump:**
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --no-owner --file=tvk_backup_$(date +%Y%m%d).dump
  ```
- **Restore:**
  ```bash
  pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" tvk_backup_YYYYMMDD.dump
  ```
- **Documents:** Back up the private `petition-documents` Supabase Storage bucket on a scheduled job using the Supabase Storage API or S3-compatible sync.

## 5. Pre-Launch Security Checklist
- [ ] `ENVIRONMENT=production` and `DEMO_MODE=false`
- [ ] Default bootstrap admin password rotated immediately after first login
- [ ] No `[DEMO]` rows mixed with live operational tables
- [ ] `SUPABASE_SERVICE_ROLE_KEY` absent from all frontend env vars & git history
- [ ] `petition-documents` bucket verified private (`public = false`)
- [ ] CORS restricted strictly to production HTTPS frontend origin
- [ ] Verified authorized Minister / Department Head profiles entered by Super Admin
