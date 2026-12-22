-- Combined Supabase Setup Script (Schema + RLS + Private Bucket + Core Defaults)
-- Paste this entire file into Supabase SQL Editor and click RUN.

-- ============================================================================
-- TVK MAKKAL SEVAI - Enterprise Petition & Grievance Management System
-- Migration 001: Normalized Relational Schema (25 Tables + Indexes + Triggers)
-- Target: Supabase PostgreSQL 15+
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ----------------------------------------------------------------------------
-- Helper trigger for automatic updated_at timestamps
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Sequence table for thread-safe Petition Reference ID generation (TVK-YYYY-XXXXX)
CREATE TABLE IF NOT EXISTS petition_ref_counters (
    year INT PRIMARY KEY,
    last_value BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION generate_petition_reference(p_year INT DEFAULT EXTRACT(YEAR FROM NOW())::INT)
RETURNS TEXT AS $$
DECLARE
    v_next BIGINT;
BEGIN
    INSERT INTO petition_ref_counters (year, last_value)
    VALUES (p_year, 1)
    ON CONFLICT (year)
    DO UPDATE SET last_value = petition_ref_counters.last_value + 1, updated_at = NOW()
    RETURNING last_value INTO v_next;

    RETURN 'TVK-' || p_year::TEXT || '-' || LPAD(v_next::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. roles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name_en VARCHAR(100) NOT NULL,
    name_ta VARCHAR(150) NOT NULL,
    description TEXT,
    is_system BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. permissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(100) NOT NULL UNIQUE,
    module VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- ----------------------------------------------------------------------------
-- 3. districts
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS districts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(30) NOT NULL UNIQUE,
    state_name VARCHAR(100) NOT NULL DEFAULT 'Tamil Nadu',
    name_en VARCHAR(120) NOT NULL UNIQUE,
    name_ta VARCHAR(160) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 4. taluks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS taluks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    district_id UUID NOT NULL REFERENCES districts(id) ON DELETE RESTRICT,
    code VARCHAR(30) NOT NULL,
    name_en VARCHAR(120) NOT NULL,
    name_ta VARCHAR(160) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (district_id, name_en)
);

-- ----------------------------------------------------------------------------
-- 5. constituencies
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS constituencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    district_id UUID NOT NULL REFERENCES districts(id) ON DELETE RESTRICT,
    taluk_id UUID REFERENCES taluks(id) ON DELETE SET NULL,
    code VARCHAR(30) NOT NULL UNIQUE,
    constituency_type VARCHAR(30) NOT NULL DEFAULT 'ASSEMBLY' CHECK (constituency_type IN ('ASSEMBLY', 'PARLIAMENTARY', 'LOCAL_BODY')),
    name_en VARCHAR(150) NOT NULL,
    name_ta VARCHAR(200) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 6. localities
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS localities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    constituency_id UUID NOT NULL REFERENCES constituencies(id) ON DELETE RESTRICT,
    taluk_id UUID REFERENCES taluks(id) ON DELETE SET NULL,
    name_en VARCHAR(150) NOT NULL,
    name_ta VARCHAR(200) NOT NULL,
    locality_type VARCHAR(30) NOT NULL DEFAULT 'VILLAGE' CHECK (locality_type IN ('VILLAGE', 'TOWN', 'WARD', 'MUNICIPALITY', 'CORPORATION_ZONE')),
    pincode VARCHAR(10),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 7. departments (Internal Party Wings / Coordination Desks vs External Govt Dept Refs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(40) NOT NULL UNIQUE,
    name_en VARCHAR(150) NOT NULL UNIQUE,
    name_ta VARCHAR(200) NOT NULL,
    department_type VARCHAR(40) NOT NULL DEFAULT 'PARTY_COORDINATION'
        CHECK (department_type IN ('PARTY_COORDINATION', 'PUBLIC_GRIEVANCE_DESK', 'EXTERNAL_GOVT_REFERRAL')),
    description TEXT,
    head_user_id UUID, -- FK added after users table exists
    contact_email VARCHAR(255),
    contact_phone VARCHAR(25),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 8. users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID UNIQUE, -- Maps to auth.users.id in Supabase Auth
    username VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT, -- Used only when local fallback auth is enabled
    full_name VARCHAR(150) NOT NULL,
    full_name_ta VARCHAR(200),
    mobile VARCHAR(20),
    designation VARCHAR(120),
    avatar_url TEXT,
    primary_role_code VARCHAR(50) NOT NULL REFERENCES roles(code),
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    district_id UUID REFERENCES districts(id) ON DELETE SET NULL,
    constituency_id UUID REFERENCES constituencies(id) ON DELETE SET NULL,
    preferred_language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ta')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

ALTER TABLE departments
    ADD CONSTRAINT fk_departments_head_user
    FOREIGN KEY (head_user_id) REFERENCES users(id) ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- 9. user_roles (supports multi-role RBAC cleanly)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    district_id UUID REFERENCES districts(id) ON DELETE SET NULL,
    constituency_id UUID REFERENCES constituencies(id) ON DELETE SET NULL,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, role_id)
);

-- ----------------------------------------------------------------------------
-- 10. minister_profiles (Minister / Department Head profiles â€” configurable, never hardcoded unverified)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS minister_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    designation_en VARCHAR(150) NOT NULL,
    designation_ta VARCHAR(200),
    portfolio_note TEXT,
    office_address TEXT,
    contact_email VARCHAR(255),
    contact_phone VARCHAR(25),
    photo_storage_path TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 11. petition_categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS petition_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(40) NOT NULL UNIQUE,
    name_en VARCHAR(150) NOT NULL,
    name_ta VARCHAR(200) NOT NULL,
    default_department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    default_sla_days INT NOT NULL DEFAULT 15 CHECK (default_sla_days > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 12. citizens
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS citizens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(150) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    alternate_mobile VARCHAR(20),
    email VARCHAR(255),
    door_number VARCHAR(60),
    street VARCHAR(200),
    village_town VARCHAR(150),
    taluk_id UUID REFERENCES taluks(id) ON DELETE SET NULL,
    taluk_name VARCHAR(120),
    district_id UUID REFERENCES districts(id) ON DELETE SET NULL,
    constituency_id UUID REFERENCES constituencies(id) ON DELETE SET NULL,
    locality_id UUID REFERENCES localities(id) ON DELETE SET NULL,
    pincode VARCHAR(10),
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 13. petitions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS petitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no VARCHAR(30) NOT NULL UNIQUE,
    citizen_id UUID NOT NULL REFERENCES citizens(id) ON DELETE RESTRICT,
    category_id UUID REFERENCES petition_categories(id) ON DELETE SET NULL,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    district_id UUID REFERENCES districts(id) ON DELETE SET NULL,
    taluk_id UUID REFERENCES taluks(id) ON DELETE SET NULL,
    constituency_id UUID REFERENCES constituencies(id) ON DELETE SET NULL,
    locality_id UUID REFERENCES localities(id) ON DELETE SET NULL,
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    received_date DATE NOT NULL,
    received_location VARCHAR(200),
    received_by_name VARCHAR(150),
    petition_source VARCHAR(80) NOT NULL DEFAULT 'IN_PERSON_OFFICE',
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL'
        CHECK (priority IN ('NORMAL', 'HIGH', 'URGENT', 'CRITICAL')),
    status VARCHAR(40) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN (
            'DRAFT',
            'RECEIVED',
            'UNDER_REVIEW',
            'ASSIGNED_TO_PARTY_MEMBER',
            'FIELD_VERIFICATION',
            'FORWARDED_TO_DEPARTMENT',
            'IN_PROGRESS',
            'ACTION_TAKEN',
            'RESOLUTION_REVIEW',
            'RESOLVED',
            'REJECTED',
            'RETURNED_FOR_CORRECTION',
            'ADDITIONAL_INFO_REQUIRED',
            'ON_HOLD',
            'REOPENED'
        )),
    due_date TIMESTAMPTZ,
    sla_days_applied INT,
    is_overdue BOOLEAN NOT NULL DEFAULT FALSE,
    rejection_reason TEXT,
    resolution_summary TEXT,
    registered_by UUID REFERENCES users(id) ON DELETE SET NULL,
    current_assignee_id UUID REFERENCES users(id) ON DELETE SET NULL,
    current_minister_id UUID REFERENCES users(id) ON DELETE SET NULL,
    current_coordinator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    current_party_member_id UUID REFERENCES users(id) ON DELETE SET NULL,
    current_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    requires_field_verification BOOLEAN NOT NULL DEFAULT TRUE,
    submitted_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 14. petition_documents (metadata referencing private Supabase Storage bucket `petition-documents`)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS petition_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
    document_type VARCHAR(50) NOT NULL
        CHECK (document_type IN (
            'ORIGINAL_PETITION',
            'SUPPORTING_DOCUMENT',
            'FIELD_VERIFICATION_PHOTO',
            'FIELD_VERIFICATION_REPORT',
            'ACTION_TAKEN_REPORT',
            'RESOLUTION_EVIDENCE',
            'OTHER'
        )),
    file_name VARCHAR(255) NOT NULL,
    storage_bucket VARCHAR(100) NOT NULL DEFAULT 'petition-documents',
    storage_path TEXT NOT NULL UNIQUE,
    mime_type VARCHAR(120) NOT NULL,
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
    checksum_sha256 VARCHAR(64),
    description TEXT,
    version INT NOT NULL DEFAULT 1,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 15. petition_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS petition_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
    assigned_to_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assigned_role_code VARCHAR(50) NOT NULL REFERENCES roles(code),
    assigned_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    due_date TIMESTAMPTZ,
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL'
        CHECK (priority IN ('NORMAL', 'HIGH', 'URGENT', 'CRITICAL')),
    instructions TEXT,
    assignment_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE'
        CHECK (assignment_status IN ('ACTIVE', 'COMPLETED', 'REASSIGNED', 'RETURNED', 'CANCELLED')),
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 16. petition_status_history (immutable append-only trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS petition_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
    from_status VARCHAR(40),
    to_status VARCHAR(40) NOT NULL,
    changed_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    remarks TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 17. field_verification_reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS field_verification_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
    submitted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    visit_date DATE NOT NULL,
    location_details TEXT,
    gps_latitude NUMERIC(10, 7),
    gps_longitude NUMERIC(10, 7),
    findings TEXT NOT NULL,
    citizen_feedback TEXT,
    recommendation VARCHAR(40) NOT NULL DEFAULT 'FORWARD_TO_DEPARTMENT'
        CHECK (recommendation IN ('FORWARD_TO_DEPARTMENT', 'REQUEST_MORE_INFO', 'NOT_GENUINE', 'ESCALATE', 'ON_HOLD')),
    verification_status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED'
        CHECK (verification_status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'RETURNED')),
    reviewed_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    reviewer_remarks TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 18. action_taken_reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS action_taken_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
    submitted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    action_date DATE NOT NULL,
    action_summary VARCHAR(255) NOT NULL,
    action_details TEXT NOT NULL,
    outcome VARCHAR(40) NOT NULL DEFAULT 'IN_PROGRESS'
        CHECK (outcome IN ('IN_PROGRESS', 'READY_FOR_REVIEW', 'ADDITIONAL_INFO_REQUIRED', 'COMPLETED', 'REJECTED')),
    external_reference_no VARCHAR(100),
    review_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW'
        CHECK (review_status IN ('PENDING_REVIEW', 'APPROVED', 'RETURNED')),
    reviewed_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    reviewer_remarks TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 19. petition_remarks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS petition_remarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
    author_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    remark_type VARCHAR(30) NOT NULL DEFAULT 'INTERNAL'
        CHECK (remark_type IN ('INTERNAL', 'OFFICIAL', 'CORRECTION', 'ESCALATION', 'RESOLUTION')),
    content TEXT NOT NULL,
    is_visible_to_lower_roles BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 20. notifications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    petition_id UUID REFERENCES petitions(id) ON DELETE SET NULL,
    notification_type VARCHAR(50) NOT NULL,
    title_en VARCHAR(200) NOT NULL,
    title_ta VARCHAR(250) NOT NULL,
    message_en TEXT NOT NULL,
    message_ta TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    channel VARCHAR(20) NOT NULL DEFAULT 'IN_APP' CHECK (channel IN ('IN_APP', 'EMAIL', 'SMS')),
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 21. sla_configurations (configurable by admin, not hardcoded as legal deadlines)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sla_configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    priority VARCHAR(20) NOT NULL CHECK (priority IN ('NORMAL', 'HIGH', 'URGENT', 'CRITICAL')),
    category_id UUID REFERENCES petition_categories(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    target_days INT NOT NULL CHECK (target_days > 0),
    warning_hours_before INT NOT NULL DEFAULT 24 CHECK (warning_hours_before >= 0),
    escalation_role_code VARCHAR(50) REFERENCES roles(code),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 22. escalations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS escalations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
    sla_config_id UUID REFERENCES sla_configurations(id) ON DELETE SET NULL,
    escalated_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    escalated_to_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    escalation_level INT NOT NULL DEFAULT 1,
    reason TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ACKNOWLEDGED', 'RESOLVED')),
    acknowledged_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 23. department_referrals (Clear separation between party coordination & external govt department referrals)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS department_referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
    from_department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    to_department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    referral_type VARCHAR(40) NOT NULL DEFAULT 'EXTERNAL_GOVT_REFERRAL'
        CHECK (referral_type IN ('INTERNAL_HANDOFF', 'EXTERNAL_GOVT_REFERRAL')),
    external_authority_name VARCHAR(200),
    external_office_address TEXT,
    external_letter_ref_no VARCHAR(120),
    referred_date DATE NOT NULL DEFAULT CURRENT_DATE,
    referred_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    response_status VARCHAR(40) NOT NULL DEFAULT 'SUBMITTED'
        CHECK (response_status IN ('DRAFT', 'SUBMITTED', 'ACKNOWLEDGED', 'IN_PROCESS', 'RESPONDED', 'CLOSED')),
    remarks TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 24. audit_logs (immutable, append-only)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    actor_email VARCHAR(255),
    actor_role VARCHAR(50),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id UUID,
    petition_id UUID REFERENCES petitions(id) ON DELETE SET NULL,
    previous_value JSONB,
    new_value JSONB,
    ip_address VARCHAR(64),
    user_agent TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 25. system_settings
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_settings (
    key VARCHAR(120) PRIMARY KEY,
    value JSONB NOT NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'GENERAL',
    description TEXT,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES FOR HIGH-PERFORMANCE SEARCH, FILTERING & ANALYTICS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_users_role ON users(primary_role_code);
CREATE INDEX IF NOT EXISTS idx_users_department ON users(department_id);
CREATE INDEX IF NOT EXISTS idx_users_district ON users(district_id);
CREATE INDEX IF NOT EXISTS idx_users_constituency ON users(constituency_id);

CREATE INDEX IF NOT EXISTS idx_taluks_district ON taluks(district_id);
CREATE INDEX IF NOT EXISTS idx_constituencies_district ON constituencies(district_id);
CREATE INDEX IF NOT EXISTS idx_localities_constituency ON localities(constituency_id);

CREATE INDEX IF NOT EXISTS idx_citizens_mobile ON citizens(mobile);
CREATE INDEX IF NOT EXISTS idx_citizens_full_name_trgm ON citizens USING GIN (full_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_citizens_district ON citizens(district_id);

CREATE INDEX IF NOT EXISTS idx_petitions_ref ON petitions(reference_no);
CREATE INDEX IF NOT EXISTS idx_petitions_status ON petitions(status);
CREATE INDEX IF NOT EXISTS idx_petitions_priority ON petitions(priority);
CREATE INDEX IF NOT EXISTS idx_petitions_dept ON petitions(department_id);
CREATE INDEX IF NOT EXISTS idx_petitions_district ON petitions(district_id);
CREATE INDEX IF NOT EXISTS idx_petitions_constituency ON petitions(constituency_id);
CREATE INDEX IF NOT EXISTS idx_petitions_category ON petitions(category_id);
CREATE INDEX IF NOT EXISTS idx_petitions_received_date ON petitions(received_date DESC);
CREATE INDEX IF NOT EXISTS idx_petitions_due_date ON petitions(due_date) WHERE status NOT IN ('RESOLVED', 'REJECTED');
CREATE INDEX IF NOT EXISTS idx_petitions_assignee ON petitions(current_assignee_id);
CREATE INDEX IF NOT EXISTS idx_petitions_subject_trgm ON petitions USING GIN (subject gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_documents_petition ON petition_documents(petition_id);
CREATE INDEX IF NOT EXISTS idx_assignments_petition ON petition_assignments(petition_id);
CREATE INDEX IF NOT EXISTS idx_assignments_user ON petition_assignments(assigned_to_user_id, assignment_status);
CREATE INDEX IF NOT EXISTS idx_status_history_petition ON petition_status_history(petition_id, created_at);
CREATE INDEX IF NOT EXISTS idx_fvr_petition ON field_verification_reports(petition_id);
CREATE INDEX IF NOT EXISTS idx_atr_petition ON action_taken_reports(petition_id);
CREATE INDEX IF NOT EXISTS idx_remarks_petition ON petition_remarks(petition_id, created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_escalations_petition ON escalations(petition_id, status);
CREATE INDEX IF NOT EXISTS idx_referrals_petition ON department_referrals(petition_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_petition ON audit_logs(petition_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action, created_at DESC);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'roles','districts','taluks','constituencies','localities',
        'departments','users','minister_profiles','petition_categories',
        'citizens','petitions','petition_assignments',
        'field_verification_reports','action_taken_reports',
        'sla_configurations','escalations','department_referrals'
    ]
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I;', tbl, tbl);
        EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at();', tbl, tbl);
    END LOOP;
END $$;

-- ============================================================================
-- APPEND-ONLY PROTECTION FOR AUDIT LOGS AND STATUS HISTORY
-- ============================================================================
CREATE OR REPLACE FUNCTION prevent_history_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Modification or deletion of immutable history/audit records is prohibited.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_history_mutation();

DROP TRIGGER IF EXISTS trg_status_history_immutable ON petition_status_history;
CREATE TRIGGER trg_status_history_immutable
    BEFORE UPDATE OR DELETE ON petition_status_history
    FOR EACH ROW EXECUTE FUNCTION prevent_history_mutation();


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


-- ============================================================================
-- CORE SYSTEM ROLES, PERMISSIONS, SLA DEFAULTS & SETTINGS (NO DEMO RECORDS)
-- ============================================================================
INSERT INTO roles (code, name_en, name_ta, description, is_system) VALUES
    ('SUPER_ADMIN', 'Super Admin', 'சூப்பர் நிர்வாகி', 'Full system administration, master data, audit logs, and workflow configuration', TRUE),
    ('MINISTER', 'Minister / Department Head', 'அமைச்சர் / துறைத் தலைவர்', 'Department head review, approval, assignment, and resolution monitoring', TRUE),
    ('PARTY_MEMBER', 'Party Member', 'கட்சி உறுப்பினர்', 'Field verification visits, photo uploads, citizen feedback, and verification reports', TRUE),
    ('DISTRICT_COORDINATOR', 'District / Constituency Coordinator', 'மாவட்ட / தொகுதி ஒருங்கிணைப்பாளர்', 'Geographical oversight, task assignment, escalation, and district analytics', TRUE),
    ('DEPARTMENT_OFFICER', 'Department Officer / Staff', 'துறை அதிகாரி / பணியாளர்', 'Petition registration, processing, action-taken reports, and evidence uploads', TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions (code, module, description) VALUES
    ('petitions:read_all', 'petitions', 'View all petitions across system'),
    ('petitions:read_scoped', 'petitions', 'View petitions within assigned role/department/jurisdiction'),
    ('petitions:create', 'petitions', 'Register physical citizen petitions'),
    ('petitions:edit_draft', 'petitions', 'Edit draft petitions before submission'),
    ('petitions:transition', 'petitions', 'Change petition workflow status'),
    ('petitions:assign', 'assignments', 'Assign or reassign petitions to staff/party members'),
    ('petitions:approve_resolution', 'petitions', 'Approve final resolution or rejection'),
    ('verification:submit', 'verification', 'Submit field verification reports'),
    ('action_taken:submit', 'action_taken', 'Submit action-taken reports'),
    ('documents:upload', 'documents', 'Upload petition documents'),
    ('documents:view', 'documents', 'Preview and download authorized petition documents'),
    ('departments:manage', 'departments', 'Manage departments and referrals'),
    ('ministers:manage', 'ministers', 'Manage minister/department head profiles'),
    ('users:manage', 'users', 'Manage user accounts and role assignments'),
    ('geography:manage', 'geography', 'Manage districts, taluks, constituencies, and localities'),
    ('reports:view', 'reports', 'View and export analytical reports'),
    ('audit:view', 'audit', 'View immutable audit logs'),
    ('settings:manage', 'settings', 'Configure SLA, workflows, and system settings')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p WHERE r.code = 'SUPER_ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO sla_configurations (name, priority, target_days, warning_hours_before, escalation_role_code, is_active)
SELECT v.name, v.priority, v.target_days, v.warning_hours_before, v.escalation_role_code, TRUE
FROM (VALUES
    ('Standard Normal Priority SLA', 'NORMAL', 15, 48, 'DISTRICT_COORDINATOR'),
    ('Elevated High Priority SLA', 'HIGH', 7, 24, 'MINISTER'),
    ('Urgent Escalation SLA', 'URGENT', 3, 12, 'MINISTER'),
    ('Critical Response SLA', 'CRITICAL', 1, 6, 'SUPER_ADMIN')
) AS v(name, priority, target_days, warning_hours_before, escalation_role_code)
WHERE NOT EXISTS (SELECT 1 FROM sla_configurations WHERE priority = v.priority AND category_id IS NULL AND department_id IS NULL);

INSERT INTO system_settings (key, value, category, description) VALUES
    ('demo_mode_enabled', 'false'::jsonb, 'SECURITY', 'Strictly false in production'),
    ('organization_name', '{"en": "TVK Makkal Sevai", "ta": "த.வெ.க மக்கள் சேவை"}'::jsonb, 'BRANDING', 'Portal display name'),
    ('max_upload_size_mb', '15'::jsonb, 'DOCUMENTS', 'Maximum allowed document upload size in MB'),
    ('allowed_file_types', '["pdf","jpg","jpeg","png","docx"]'::jsonb, 'DOCUMENTS', 'Permitted file extensions'),
    ('notification_channels', '{"in_app": true, "email": false, "sms": false}'::jsonb, 'NOTIFICATIONS', 'Configured notification providers'),
    ('reference_prefix', '"TVK"'::jsonb, 'WORKFLOW', 'Prefix for generated petition reference numbers'),
    ('require_original_scan', 'true'::jsonb, 'WORKFLOW', 'Require scanned original letter before submitting petition')
ON CONFLICT (key) DO NOTHING;