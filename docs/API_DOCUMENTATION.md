# API Documentation — TVK Makkal Sevai (`/api/v1`)

Interactive OpenAPI documentation is automatically served at `/api/docs` when `ENVIRONMENT != production`.

## Authentication & Security
- Send `Authorization: Bearer <token>` on all protected routes.
- FastAPI verifies Supabase Auth JWT (`SUPABASE_JWT_SECRET`) or app-issued HS256 JWT (`JWT_SECRET_KEY`).
- Role, department, and geographical scoping are **always** resolved from the database — role headers/claims sent by the frontend are never trusted.

## Core Endpoints

| Module | Method | Endpoint | Access |
|---|---|---|---|
| Health | GET | `/health` | Public |
| Auth | POST | `/auth/login` | Public |
| Auth | POST | `/auth/logout` | Authenticated |
| Auth | GET | `/auth/me` | Authenticated |
| Auth | PUT | `/auth/profile` | Authenticated |
| Auth | POST | `/auth/change-password` | Authenticated |
| Auth | POST | `/auth/forgot-password` | Public |
| Auth | POST | `/auth/reset-password` | Public |
| Auth | POST | `/auth/demo-switch` | Dev/Demo ONLY (`403` in prod) |
| Users | GET/POST/PUT | `/users`, `/users/{id}` | Admin (GET: Admin/Minister/Coord) |
| Roles | GET | `/roles` | Authenticated |
| Ministers | GET/POST/PUT | `/ministers`, `/ministers/{id}` | GET: Auth; Write: Super Admin |
| Departments | GET/POST/PUT | `/departments`, `/departments/{id}` | GET: Auth; Write: Super Admin |
| Referrals | POST | `/referrals` | Authenticated |
| Categories | GET/POST | `/categories` | GET: Auth; Write: Super Admin |
| Geography | GET/POST | `/geography/{districts\|taluks\|constituencies\|localities}` | GET: Auth; Write: Super Admin |
| Petitions | GET/POST | `/petitions` | Scoped RBAC (Create: Staff/Admin/Minister/Coord) |
| Petitions | GET/PUT | `/petitions/{id}` | Scoped RBAC |
| Petitions | POST | `/petitions/{id}/status` | Workflow-engine enforced |
| Petitions | POST | `/petitions/{id}/remarks` | Scoped RBAC |
| Petitions | GET | `/petitions/export?format=csv\|xlsx\|pdf` | Scoped RBAC |
| Assignments | GET/POST | `/assignments` | Create: Admin/Minister/Coord |
| Verification | GET/POST | `/verification/reports` | Submit: Party Member/Coord/Admin |
| Verification | POST | `/verification/reports/{id}/review` | Minister/Coord/Admin |
| Action Taken | GET/POST | `/action-taken/reports` | Submit: Officer/Minister/Admin |
| Action Taken | POST | `/action-taken/reports/{id}/review` | Minister/Admin |
| Documents | GET | `/documents` | Scoped RBAC |
| Documents | POST | `/documents/upload` | Scoped RBAC (multipart, max 15 MB) |
| Documents | GET | `/documents/{id}/signed-url` | Scoped RBAC (logs DOCUMENT_VIEWED audit) |
| Documents | GET | `/documents/{id}/download?token=...` | Signed short-lived token |
| Notifications | GET | `/notifications` | Owner only |
| Notifications | POST | `/notifications/{id}/read`, `/notifications/read-all` | Owner only |
| Dashboard | GET | `/dashboard/summary` | Dynamic DB-backed, scoped per role |
| Reports | GET | `/reports/generate?report_type=...&format=json\|csv\|xlsx\|pdf` | Admin/Minister/Coord |
| SLA | GET/PUT | `/sla/configurations`, `/sla/configurations/{id}` | PUT: Super Admin |
| Escalations | POST | `/escalations` | Admin/Minister/Coord |
| Audit Logs | GET | `/audit-logs` | Super Admin only (read-only) |
| Settings | GET/PUT | `/settings`, `/settings/{key}` | PUT: Super Admin |
