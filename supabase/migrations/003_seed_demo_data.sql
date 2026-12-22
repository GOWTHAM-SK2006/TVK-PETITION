-- ============================================================================
-- TVK MAKKAL SEVAI
-- Migration 003: Seed Roles, Permissions, SLA Defaults & CLEARLY LABELED [DEMO] DATA
-- WARNING: All names, petitions, citizens, and profiles below are synthetic DEMO
--          records for development/testing ONLY. Do NOT mix with live records.
-- ============================================================================

-- 1. Roles
INSERT INTO roles (code, name_en, name_ta, description, is_system) VALUES
    ('SUPER_ADMIN', 'Super Admin', 'சூப்பர் நிர்வாகி', 'Full system administration, master data, audit logs, and workflow configuration', TRUE),
    ('MINISTER', 'Minister / Department Head', 'அமைச்சர் / துறைத் தலைவர்', 'Department head review, approval, assignment, and resolution monitoring', TRUE),
    ('PARTY_MEMBER', 'Party Member', 'கட்சி உறுப்பினர்', 'Field verification visits, photo uploads, citizen feedback, and verification reports', TRUE),
    ('DISTRICT_COORDINATOR', 'District / Constituency Coordinator', 'மாவட்ட / தொகுதி ஒருங்கிணைப்பாளர்', 'Geographical oversight, task assignment, escalation, and district analytics', TRUE),
    ('DEPARTMENT_OFFICER', 'Department Officer / Staff', 'துறை அதிகாரி / பணியாளர்', 'Petition registration, processing, action-taken reports, and evidence uploads', TRUE)
ON CONFLICT (code) DO NOTHING;

-- 2. Permissions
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

-- Map permissions to roles
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p WHERE r.code = 'SUPER_ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'petitions:read_scoped','petitions:create','petitions:edit_draft','petitions:transition',
    'petitions:assign','petitions:approve_resolution','documents:upload','documents:view','reports:view'
) WHERE r.code = 'MINISTER'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'petitions:read_scoped','petitions:create','petitions:transition','petitions:assign',
    'documents:upload','documents:view','reports:view'
) WHERE r.code = 'DISTRICT_COORDINATOR'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'petitions:read_scoped','verification:submit','documents:upload','documents:view'
) WHERE r.code = 'PARTY_MEMBER'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN (
    'petitions:read_scoped','petitions:create','petitions:edit_draft','petitions:transition',
    'action_taken:submit','documents:upload','documents:view'
) WHERE r.code = 'DEPARTMENT_OFFICER'
ON CONFLICT DO NOTHING;

-- 3. Default SLA Configurations (Configurable by Admin — NOT statutory legal deadlines)
INSERT INTO sla_configurations (name, priority, target_days, warning_hours_before, escalation_role_code, is_active)
SELECT v.name, v.priority, v.target_days, v.warning_hours_before, v.escalation_role_code, TRUE
FROM (VALUES
    ('Standard Normal Priority SLA', 'NORMAL', 15, 48, 'DISTRICT_COORDINATOR'),
    ('Elevated High Priority SLA', 'HIGH', 7, 24, 'MINISTER'),
    ('Urgent Escalation SLA', 'URGENT', 3, 12, 'MINISTER'),
    ('Critical Response SLA', 'CRITICAL', 1, 6, 'SUPER_ADMIN')
) AS v(name, priority, target_days, warning_hours_before, escalation_role_code)
WHERE NOT EXISTS (SELECT 1 FROM sla_configurations WHERE priority = v.priority AND category_id IS NULL AND department_id IS NULL);

-- 4. System Settings
INSERT INTO system_settings (key, value, category, description) VALUES
    ('demo_mode_enabled', 'true'::jsonb, 'SECURITY', 'Allow clearly labeled DEMO role preview/seeding in development only'),
    ('organization_name', '{"en": "TVK Makkal Sevai", "ta": "த.வெ.க மக்கள் சேவை"}'::jsonb, 'BRANDING', 'Portal display name'),
    ('max_upload_size_mb', '15'::jsonb, 'DOCUMENTS', 'Maximum allowed document upload size in MB'),
    ('allowed_file_types', '["pdf","jpg","jpeg","png","docx"]'::jsonb, 'DOCUMENTS', 'Permitted file extensions'),
    ('notification_channels', '{"in_app": true, "email": false, "sms": false}'::jsonb, 'NOTIFICATIONS', 'Configured notification providers'),
    ('reference_prefix', '"TVK"'::jsonb, 'WORKFLOW', 'Prefix for generated petition reference numbers'),
    ('require_original_scan', 'true'::jsonb, 'WORKFLOW', 'Require scanned original letter before submitting petition')
ON CONFLICT (key) DO NOTHING;

-- 5. [DEMO] Geographic Hierarchy (Tamil Nadu sample districts/taluks/constituencies/localities)
INSERT INTO districts (code, name_en, name_ta, is_demo) VALUES
    ('CHN', 'Chennai', 'சென்னை', TRUE),
    ('CBE', 'Coimbatore', 'கோயம்புத்தூர்', TRUE),
    ('MDU', 'Madurai', 'மதுரை', TRUE),
    ('TRY', 'Tiruchirappalli', 'திருச்சிராப்பள்ளி', TRUE),
    ('SLM', 'Salem', 'சேலம்', TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO taluks (district_id, code, name_en, name_ta, is_demo)
SELECT d.id, v.code, v.name_en, v.name_ta, TRUE
FROM (VALUES
    ('CHN', 'CHN-MYL', 'Mylapore', 'மயிலாப்பூர்'),
    ('CHN', 'CHN-EGM', 'Egmore', 'எழும்பூர்'),
    ('CBE', 'CBE-NOR', 'Coimbatore North', 'கோயம்புத்தூர் வடக்கு'),
    ('MDU', 'MDU-SOU', 'Madurai South', 'மதுரை தெற்கு'),
    ('TRY', 'TRY-SRG', 'Srirangam', 'ஸ்ரீரங்கம்'),
    ('SLM', 'SLM-WES', 'Salem West', 'சேலம் மேற்கு')
) AS v(dcode, code, name_en, name_ta)
JOIN districts d ON d.code = v.dcode
ON CONFLICT (district_id, name_en) DO NOTHING;

INSERT INTO constituencies (district_id, taluk_id, code, constituency_type, name_en, name_ta, is_demo)
SELECT d.id, t.id, v.code, 'ASSEMBLY', v.name_en, v.name_ta, TRUE
FROM (VALUES
    ('CHN', 'CHN-MYL', 'AC-025', 'Mylapore', 'மயிலாப்பூர்'),
    ('CHN', 'CHN-EGM', 'AC-016', 'Egmore', 'எழும்பூர்'),
    ('CBE', 'CBE-NOR', 'AC-118', 'Coimbatore North', 'கோயம்புத்தூர் வடக்கு'),
    ('MDU', 'MDU-SOU', 'AC-192', 'Madurai South', 'மதுரை தெற்கு'),
    ('TRY', 'TRY-SRG', 'AC-139', 'Srirangam', 'ஸ்ரீரங்கம்'),
    ('SLM', 'SLM-WES', 'AC-088', 'Salem West', 'சேலம் மேற்கு')
) AS v(dcode, tcode, code, name_en, name_ta)
JOIN districts d ON d.code = v.dcode
JOIN taluks t ON t.code = v.tcode
ON CONFLICT (code) DO NOTHING;

INSERT INTO localities (constituency_id, taluk_id, name_en, name_ta, locality_type, pincode, is_demo)
SELECT c.id, t.id, v.name_en, v.name_ta, v.ltype, v.pincode, TRUE
FROM (VALUES
    ('AC-025', 'CHN-MYL', 'Mandaveli', 'மந்தவெளி', 'WARD', '600028'),
    ('AC-016', 'CHN-EGM', 'Purasawalkam', 'புரசைவாக்கம்', 'WARD', '600007'),
    ('AC-118', 'CBE-NOR', 'Gandhipuram', 'காந்திபுரம்', 'CORPORATION_ZONE', '641012'),
    ('AC-192', 'MDU-SOU', 'Villapuram', 'வில்லாபுரம்', 'WARD', '625012'),
    ('AC-139', 'TRY-SRG', 'Thiruvanaikovil', 'திருவானைக்கோவில்', 'TOWN', '620005'),
    ('AC-088', 'SLM-WES', 'Suramangalam', 'சூரமங்கலம்', 'WARD', '636005')
) AS v(ccode, tcode, name_en, name_ta, ltype, pincode)
JOIN constituencies c ON c.code = v.ccode
JOIN taluks t ON t.code = v.tcode
WHERE NOT EXISTS (SELECT 1 FROM localities l WHERE l.name_en = v.name_en AND l.constituency_id = c.id);

-- 6. [DEMO] Departments (Configurable party coordination desks vs external govt referral categories)
INSERT INTO departments (code, name_en, name_ta, department_type, description, contact_email, is_demo) VALUES
    ('WATER-DESK', 'Water Supply & Drainage Desk', 'குடிநீர் மற்றும் வடிகால் பிரிவு', 'PARTY_COORDINATION', '[DEMO] Coordination desk for drinking water & drainage petitions', 'water.demo@tvkmakkalsevai.local', TRUE),
    ('ROADS-DESK', 'Roads & Civic Infrastructure Desk', 'சாலை மற்றும் நகராட்சி உள்கட்டமைப்பு பிரிவு', 'PARTY_COORDINATION', '[DEMO] Coordination desk for road repairs, streetlights, and civic issues', 'roads.demo@tvkmakkalsevai.local', TRUE),
    ('HEALTH-DESK', 'Public Health & Welfare Desk', 'பொது சுகாதாரம் மற்றும் நலன் பிரிவு', 'PARTY_COORDINATION', '[DEMO] Coordination desk for healthcare access and sanitation petitions', 'health.demo@tvkmakkalsevai.local', TRUE),
    ('EDU-DESK', 'Education & Youth Assistance Desk', 'கல்வி மற்றும் இளைஞர் உதவி பிரிவு', 'PARTY_COORDINATION', '[DEMO] Coordination desk for school infrastructure & scholarship referrals', 'edu.demo@tvkmakkalsevai.local', TRUE),
    ('REV-REF', 'Revenue & Land Records (External Referral)', 'வருவாய் மற்றும் நிலப் பதிவுகள் (வெளித்துறை பரிந்துரை)', 'EXTERNAL_GOVT_REFERRAL', '[DEMO] Tracks formal referrals sent to statutory government revenue offices', 'revenue.ref.demo@tvkmakkalsevai.local', TRUE),
    ('ELEC-DESK', 'Power & Street Lighting Desk', 'மின்சாரம் மற்றும் தெருவிளக்கு பிரிவு', 'PARTY_COORDINATION', '[DEMO] Coordination desk for electricity disruption and lighting petitions', 'power.demo@tvkmakkalsevai.local', TRUE)
ON CONFLICT (code) DO NOTHING;

-- 7. Petition Categories
INSERT INTO petition_categories (code, name_en, name_ta, default_department_id, default_sla_days, is_demo)
SELECT v.code, v.name_en, v.name_ta, d.id, v.sla_days, TRUE
FROM (VALUES
    ('WATER', 'Drinking Water Supply', 'குடிநீர் விநியோகம்', 'WATER-DESK', 7),
    ('DRAINAGE', 'Sewage & Drainage', 'கழிவுநீர் மற்றும் வடிகால்', 'WATER-DESK', 7),
    ('ROADS', 'Road Repair & Potholes', 'சாலை சீரமைப்பு', 'ROADS-DESK', 15),
    ('STREETLIGHT', 'Street Lights & Power', 'தெருவிளக்கு மற்றும் மின்சாரம்', 'ELEC-DESK', 3),
    ('HEALTH', 'Healthcare & Sanitation', 'சுகாதாரம் மற்றும் துப்புரவு', 'HEALTH-DESK', 3),
    ('EDUCATION', 'School & Scholarship Help', 'பள்ளி மற்றும் கல்வி உதவித்தொகை', 'EDU-DESK', 15),
    ('PATTA', 'Patta / Land Record Referral', 'பட்டா / நில ஆவண பரிந்துரை', 'REV-REF', 15),
    ('RATION', 'Civic Entitlements & Welfare', 'நலத்திட்டங்கள் மற்றும் உதவிகள்', 'HEALTH-DESK', 10)
) AS v(code, name_en, name_ta, dcode, sla_days)
JOIN departments d ON d.code = v.dcode
ON CONFLICT (code) DO NOTHING;
