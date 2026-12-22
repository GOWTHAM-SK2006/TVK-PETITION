# Railway + Supabase Deployment Guide — TVK Makkal Sevai

Deploy **both** services (FastAPI backend + Next.js frontend) on **Railway**, connected to **Supabase** (PostgreSQL + Auth + private Storage bucket `petition-documents`).

---

## Step 1: Configure Supabase (5 minutes)

1. Go to [https://supabase.com](https://supabase.com) and create a new project (choose **Mumbai / `ap-south-1`** for lowest latency in Tamil Nadu).
2. Open **SQL Editor → New Query**.
3. Copy the entire contents of [`supabase/FULL_SUPABASE_SETUP.sql`](../supabase/FULL_SUPABASE_SETUP.sql), paste it in, and click **Run**.
   - This creates all **25 normalized tables**, immutable audit/history triggers, `generate_petition_reference()`, RLS policies, core roles/SLAs/settings, and the **private** `petition-documents` storage bucket (`public = false`, 15 MB limit).
   - *(Optional, staging only)* If you want synthetic `[DEMO]` districts/departments/petitions for testing, also run `supabase/migrations/003_seed_demo_data.sql`. Do **not** run demo seed data in production.
4. Go to **Storage → Buckets** and confirm **`petition-documents`** shows **Private** (not Public).
5. Copy these credentials from **Project Settings**:
   - **Connect → Session Pooler URI (Port `5432`, IPv4 compatible)** → use as `DATABASE_URL`
     > **Important:** Use **Session Pooler** (`aws-0-<region>.pooler.supabase.com:5432`), NOT the direct `db.<ref>.supabase.co` URI (direct connections are IPv6-only on newer Supabase projects and fail from Railway IPv4 containers).
   - **API → Project URL** → `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL`
   - **API → `anon` public key** → `SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **API → `service_role` secret key** → `SUPABASE_SERVICE_ROLE_KEY` (**Backend ONLY — never put in frontend!**)
   - **API → JWT Secret** → `SUPABASE_JWT_SECRET`

---

## Step 2: Push Code to GitHub

Railway deploys directly from your GitHub repository:

```powershell
cd "c:\Users\surul\Desktop\TVK- Petition"
git init
git add .
git commit -m "Initial TVK Makkal Sevai Railway + Supabase setup"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/tvk-makkal-sevai.git
git push -u origin main
```

---

## Step 3: Deploy Backend Service on Railway

1. In [https://railway.app](https://railway.app), click **New Project → Deploy from GitHub repo** and select `tvk-makkal-sevai`.
2. Open the created service → **Settings**:
   - **Service Name:** `tvk-backend`
   - **Root Directory:** `backend`
   - **Builder:** Dockerfile (`backend/Dockerfile` + `backend/railway.json` are detected automatically)
   - **Healthcheck Path:** `/api/v1/health`
3. Go to **Variables** and add:

| Variable | Value |
|---|---|
| `ENVIRONMENT` | `production` |
| `DEMO_MODE` | `false` |
| `API_PREFIX` | `/api/v1` |
| `DATABASE_URL` | `postgresql://postgres.<REF>:<PASS>@aws-0-ap-south-1.pooler.supabase.com:5432/postgres` |
| `AUTO_CREATE_TABLES` | `false` |
| `DB_SSL_REQUIRE` | `true` |
| `SUPABASE_URL` | `https://<REF>.supabase.co` |
| `SUPABASE_ANON_KEY` | `<your-anon-key>` |
| `SUPABASE_SERVICE_ROLE_KEY` | `<your-service-role-key>` |
| `SUPABASE_JWT_SECRET` | `<your-jwt-secret>` |
| `SUPABASE_STORAGE_BUCKET` | `petition-documents` |
| `JWT_SECRET_KEY` | `<64+ char random string>` |
| `CORS_ORIGINS` | `https://${{tvk-frontend.RAILWAY_PUBLIC_DOMAIN}}` *(auto-links your frontend service once created!)* |
| `BOOTSTRAP_ADMIN_EMAIL` | `<your-admin-email>` |
| `BOOTSTRAP_ADMIN_PASSWORD` | `<strong-initial-password>` |

> **Never set `PORT=5432` in Railway Variables!** Railway manages `PORT` automatically for your FastAPI web server. If using discrete DB fields instead of `DATABASE_URL`, use `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` (special characters like `@` are auto-URL-encoded).

4. Go to **Settings → Networking → Generate Domain**.
5. Test in your browser:
   ```
   https://<YOUR_BACKEND_DOMAIN>/api/v1/health
   ```
   Expected response:
   ```json
   {
     "status": "ok",
     "database": "connected",
     "database_dialect": "postgresql",
     "storage_backend": "supabase"
   }
   ```

---

## Step 4: Deploy Frontend Service on Railway (Auto-Linked)

1. Inside the **same Railway project**, click **+ New → GitHub Repo** and select `GOWTHAM-SK2006/TVK-PETITION` (`main` branch).
2. Open the new service → **Settings**:
   - **Service Name:** `tvk-frontend`
   - **Root Directory:** `frontend`
   - **Builder:** Dockerfile (`frontend/Dockerfile` + `frontend/railway.json` with `watchPatterns: ["frontend/**"]`)
   - **Healthcheck Path:** `/login`
3. Go to **Variables** and add:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://${{tvk-backend.RAILWAY_PUBLIC_DOMAIN}}/api/v1` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<REF>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `<your-anon-key>` |

   > **Auto-Deploy Active:** Both `tvk-backend` and `tvk-frontend` automatically redeploy whenever you push to `main`. `watchPatterns` ensures backend-only pushes only rebuild `tvk-backend`, and frontend-only pushes only rebuild `tvk-frontend`.
   > **Note:** On Next.js Docker builds, `NEXT_PUBLIC_*` values are baked in at **build time**. If you change one later, click **Redeploy**.
4. Go to **Settings → Networking → Generate Domain** to get your live public URL.

---

## Step 5: Verify First Login

1. Open `https://<YOUR_FRONTEND_DOMAIN>/login`.
2. Sign in with `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD`.
3. Immediately change your password under **My Profile → Change Password**.
4. Configure verified **Departments**, **Districts / Constituencies**, **Minister / Department Head Profiles**, and **Staff Accounts**.
5. *(Optional)* Add your official unmodified TVK flag image at `frontend/public/tvk-flag.png` and push to GitHub to redeploy.

---

## Troubleshooting Checklist

| Symptom | Cause & Fix |
|---|---|
| Health check shows `"database": "error"` / `Network is unreachable` | You used the IPv6 direct DB URI. Switch `DATABASE_URL` to Supabase **Session Pooler (port 5432)**. |
| `operator does not exist: uuid = character varying` | Already prevented in this repo by `GUID` TypeDecorator in `backend/app/models/base.py`. Make sure latest code is pushed. |
| Browser shows **CORS error** on login | Confirm `CORS_ORIGINS` in `tvk-backend` matches your exact `https://...` frontend domain with **no trailing slash**. |
| Frontend still calls `localhost:8000` | `NEXT_PUBLIC_API_URL` wasn't set before build. Set it in `tvk-frontend` → Variables and click **Redeploy**. |
| Document upload returns `502` | Check `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and verify the `petition-documents` bucket exists in Supabase Storage. |
| Want `[DEMO]` sample data on a staging Railway instance? | Set `DEMO_MODE=true` and `ENVIRONMENT=development` on staging only (never in production). |
