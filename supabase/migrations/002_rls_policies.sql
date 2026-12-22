-- ============================================================================
-- TVK MAKKAL SEVAI
-- Migration 002: Supabase Row Level Security (RLS) & Private Storage Bucket
-- NOTE: FastAPI connects via backend service role / pooled DB URL and enforces
--       RBAC strictly server-side. These RLS policies protect direct Supabase
--       client access as defense-in-depth.
-- ============================================================================

-- Helper functions reading authenticated user profile safely
CREATE OR REPLACE FUNCTION current_app_user_id()
RETURNS UUID AS $$
    SELECT id FROM users WHERE auth_user_id = auth.uid() AND is_active = TRUE AND deleted_at IS NULL LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION current_app_role()
RETURNS TEXT AS $$
    SELECT primary_role_code FROM users WHERE auth_user_id = auth.uid() AND is_active = TRUE AND deleted_at IS NULL LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION current_app_department_id()
RETURNS UUID AS $$
    SELECT department_id FROM users WHERE auth_user_id = auth.uid() AND is_active = TRUE AND deleted_at IS NULL LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION current_app_district_id()
RETURNS UUID AS $$
    SELECT district_id FROM users WHERE auth_user_id = auth.uid() AND is_active = TRUE AND deleted_at IS NULL LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Enable RLS across sensitive application tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE citizens ENABLE ROW LEVEL SECURITY;
ALTER TABLE petitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE petition_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE petition_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE petition_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE field_verification_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_taken_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE petition_remarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE department_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Users: self or SUPER_ADMIN
CREATE POLICY users_select_policy ON users
    FOR SELECT USING (
        current_app_role() = 'SUPER_ADMIN'
        OR auth_user_id = auth.uid()
        OR (current_app_role() IN ('MINISTER', 'DISTRICT_COORDINATOR') AND department_id = current_app_department_id())
    );

CREATE POLICY users_admin_modify ON users
    FOR ALL USING (current_app_role() = 'SUPER_ADMIN')
    WITH CHECK (current_app_role() = 'SUPER_ADMIN');

-- Petitions: scoped by role, department, district, and direct assignment
CREATE POLICY petitions_select_scoped ON petitions
    FOR SELECT USING (
        deleted_at IS NULL AND (
            current_app_role() = 'SUPER_ADMIN'
            OR (current_app_role() = 'MINISTER' AND department_id = current_app_department_id())
            OR (current_app_role() = 'DISTRICT_COORDINATOR' AND district_id = current_app_district_id())
            OR current_assignee_id = current_app_user_id()
            OR current_party_member_id = current_app_user_id()
            OR current_officer_id = current_app_user_id()
            OR registered_by = current_app_user_id()
        )
    );

CREATE POLICY petitions_insert_authorized ON petitions
    FOR INSERT WITH CHECK (
        current_app_role() IN ('SUPER_ADMIN', 'MINISTER', 'DISTRICT_COORDINATOR', 'DEPARTMENT_OFFICER')
    );

CREATE POLICY petitions_update_authorized ON petitions
    FOR UPDATE USING (
        current_app_role() = 'SUPER_ADMIN'
        OR (current_app_role() = 'MINISTER' AND department_id = current_app_department_id())
        OR (current_app_role() = 'DISTRICT_COORDINATOR' AND district_id = current_app_district_id())
        OR current_assignee_id = current_app_user_id()
        OR current_officer_id = current_app_user_id()
    );

-- Citizens follow petition visibility
CREATE POLICY citizens_select_scoped ON citizens
    FOR SELECT USING (
        current_app_role() = 'SUPER_ADMIN'
        OR EXISTS (
            SELECT 1 FROM petitions p WHERE p.citizen_id = citizens.id AND p.deleted_at IS NULL
        )
    );

-- Documents follow petition visibility
CREATE POLICY documents_select_scoped ON petition_documents
    FOR SELECT USING (
        deleted_at IS NULL AND (
            current_app_role() = 'SUPER_ADMIN'
            OR EXISTS (SELECT 1 FROM petitions p WHERE p.id = petition_documents.petition_id AND p.deleted_at IS NULL)
        )
    );

-- Notifications: strictly owner or SUPER_ADMIN
CREATE POLICY notifications_own_only ON notifications
    FOR ALL USING (user_id = current_app_user_id() OR current_app_role() = 'SUPER_ADMIN')
    WITH CHECK (user_id = current_app_user_id() OR current_app_role() = 'SUPER_ADMIN');

-- Audit logs: read-only for SUPER_ADMIN only; no UPDATE/DELETE
CREATE POLICY audit_logs_read_admin ON audit_logs
    FOR SELECT USING (current_app_role() = 'SUPER_ADMIN');

-- System settings: read for authenticated users, write for SUPER_ADMIN
CREATE POLICY settings_read_all ON system_settings
    FOR SELECT USING (current_app_user_id() IS NOT NULL);

CREATE POLICY settings_write_admin ON system_settings
    FOR ALL USING (current_app_role() = 'SUPER_ADMIN')
    WITH CHECK (current_app_role() = 'SUPER_ADMIN');

-- ============================================================================
-- PRIVATE SUPABASE STORAGE BUCKET: `petition-documents`
-- Do NOT make public. Access strictly via FastAPI signed URLs.
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'petition-documents',
    'petition-documents',
    FALSE,
    15728640, -- 15 MB per file
    ARRAY[
        'application/pdf',
        'image/jpeg',
        'image/png',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
)
ON CONFLICT (id) DO UPDATE
SET public = FALSE,
    file_size_limit = 15728640,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Block anonymous/public storage reads; only authenticated backend/authorized policies
DROP POLICY IF EXISTS "No public access to petition documents" ON storage.objects;
CREATE POLICY "No public access to petition documents"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'petition-documents'
        AND auth.role() = 'service_role'
    );
