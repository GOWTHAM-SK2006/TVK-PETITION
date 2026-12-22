"""
Idempotent seed service for initial roles, permissions, master data,
and CLEARLY LABELED [DEMO] records (never mixed with real operational data).
"""
from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.permissions import (
    ROLE_DEPARTMENT_OFFICER,
    ROLE_DISTRICT_COORDINATOR,
    ROLE_MINISTER,
    ROLE_PARTY_MEMBER,
    ROLE_SUPER_ADMIN,
)
from app.core.security import hash_password
from app.models.auth import MinisterProfile, Role, User
from app.models.geography import Constituency, District, Locality, Taluk
from app.models.organization import Department, DepartmentReferral, SLAConfiguration, SystemSetting
from app.models.petition import (
    ActionTakenReport,
    AuditLog,
    Citizen,
    Escalation,
    FieldVerificationReport,
    Notification,
    Petition,
    PetitionAssignment,
    PetitionCategory,
    PetitionRemark,
    PetitionStatusHistory,
)


def seed_database(db: Session) -> None:
    # 1. Roles
    roles_data = [
        (ROLE_SUPER_ADMIN, "Super Admin", "சூப்பர் நிர்வாகி", "Full system access and administration"),
        (ROLE_MINISTER, "Minister / Department Head", "அமைச்சர் / துறைத் தலைவர்", "Department review, approval, and monitoring"),
        (ROLE_PARTY_MEMBER, "Party Member", "கட்சி உறுப்பினர்", "Field verification visits and reporting"),
        (ROLE_DISTRICT_COORDINATOR, "District / Constituency Coordinator", "மாவட்ட / தொகுதி ஒருங்கிணைப்பாளர்", "Geographical jurisdiction coordination"),
        (ROLE_DEPARTMENT_OFFICER, "Department Officer / Staff", "துறை அதிகாரி / பணியாளர்", "Petition registration, processing, and ATR"),
    ]
    for code, ne, nt, desc in roles_data:
        if not db.query(Role).filter(Role.code == code).first():
            db.add(Role(code=code, name_en=ne, name_ta=nt, description=desc))
    db.flush()

    # 2. Default SLA Configs
    sla_defaults = [
        ("Standard Normal Priority SLA", "NORMAL", 15, 48, ROLE_DISTRICT_COORDINATOR),
        ("Elevated High Priority SLA", "HIGH", 7, 24, ROLE_MINISTER),
        ("Urgent Escalation SLA", "URGENT", 3, 12, ROLE_MINISTER),
        ("Critical Response SLA", "CRITICAL", 1, 6, ROLE_SUPER_ADMIN),
    ]
    for name, prio, days, warn, esc_role in sla_defaults:
        exists = db.query(SLAConfiguration).filter(
            SLAConfiguration.priority == prio,
            SLAConfiguration.category_id.is_(None),
            SLAConfiguration.department_id.is_(None),
        ).first()
        if not exists:
            db.add(SLAConfiguration(name=name, priority=prio, target_days=days, warning_hours_before=warn, escalation_role_code=esc_role))

    # 3. Default System Settings
    settings_defaults = [
        ("demo_mode_enabled", settings.DEMO_MODE, "SECURITY", "Enable DEMO mode switcher in non-production"),
        ("organization_name", {"en": "TVK Makkal Sevai", "ta": "த.வெ.க மக்கள் சேவை"}, "BRANDING", "Portal name"),
        ("max_upload_size_mb", settings.MAX_UPLOAD_SIZE_MB, "DOCUMENTS", "Max file size per document"),
        ("allowed_file_types", ["pdf", "jpg", "jpeg", "png", "docx"], "DOCUMENTS", "Allowed extensions"),
        ("notification_channels", {"in_app": True, "email": False, "sms": False}, "NOTIFICATIONS", "Notification providers"),
        ("reference_prefix", "TVK", "WORKFLOW", "Petition reference prefix"),
        ("require_original_scan", True, "WORKFLOW", "Require scanned letter before submission"),
    ]
    for k, v, cat, desc in settings_defaults:
        if not db.query(SystemSetting).filter(SystemSetting.key == k).first():
            db.add(SystemSetting(key=k, value=v, category=cat, description=desc))
    db.flush()

    # 4. Super Admin bootstrap account (also upgrades legacy default email if present)
    admin = db.query(User).filter(User.email == settings.BOOTSTRAP_ADMIN_EMAIL.lower()).first()
    if not admin:
        legacy_admin = db.query(User).filter(User.username == "superadmin").first()
        if legacy_admin and legacy_admin.email == "admin@tvkmakkalsevai.local":
            legacy_admin.email = settings.BOOTSTRAP_ADMIN_EMAIL.lower()
            legacy_admin.password_hash = hash_password(settings.BOOTSTRAP_ADMIN_PASSWORD)
            legacy_admin.is_active = True
            admin = legacy_admin
        else:
            admin = User(
                username="superadmin",
                email=settings.BOOTSTRAP_ADMIN_EMAIL.lower(),
                password_hash=hash_password(settings.BOOTSTRAP_ADMIN_PASSWORD),
                full_name="System Administrator",
                full_name_ta="கணினி நிர்வாகி",
                designation="Super Administrator",
                primary_role_code=ROLE_SUPER_ADMIN,
                is_active=True,
                is_demo=settings.DEMO_MODE,
            )
            db.add(admin)
        db.flush()

    # Only seed synthetic DEMO dataset when DEMO_MODE is explicitly enabled
    if not settings.DEMO_MODE:
        db.commit()
        return

    # 5. Geography (DEMO)
    districts_seed = [
        ("CHN", "Chennai", "சென்னை"),
        ("CBE", "Coimbatore", "கோயம்புத்தூர்"),
        ("MDU", "Madurai", "மதுரை"),
        ("TRY", "Tiruchirappalli", "திருச்சிராப்பள்ளி"),
        ("SLM", "Salem", "சேலம்"),
    ]
    district_map: dict[str, District] = {}
    for code, ne, nt in districts_seed:
        d = db.query(District).filter(District.code == code).first()
        if not d:
            d = District(code=code, name_en=ne, name_ta=nt, is_demo=True)
            db.add(d)
            db.flush()
        district_map[code] = d

    const_seed = [
        ("CHN", "CHN-MYL", "Mylapore", "மயிலாப்பூர்", "AC-025", "Mandaveli", "மந்தவெளி", "600028"),
        ("CHN", "CHN-EGM", "Egmore", "எழும்பூர்", "AC-016", "Purasawalkam", "புரசைவாக்கம்", "600007"),
        ("CBE", "CBE-NOR", "Coimbatore North", "கோயம்புத்தூர் வடக்கு", "AC-118", "Gandhipuram", "காந்திபுரம்", "641012"),
        ("MDU", "MDU-SOU", "Madurai South", "மதுரை தெற்கு", "AC-192", "Villapuram", "வில்லாபுரம்", "625012"),
        ("TRY", "TRY-SRG", "Srirangam", "ஸ்ரீரங்கம்", "AC-139", "Thiruvanaikovil", "திருவானைக்கோவில்", "620005"),
        ("SLM", "SLM-WES", "Salem West", "சேலம் மேற்கு", "AC-088", "Suramangalam", "சூரமங்கலம்", "636005"),
    ]
    const_map: dict[str, Constituency] = {}
    for dcode, tcode, ne, nt, ccode, lname, lta, pin in const_seed:
        d = district_map[dcode]
        t = db.query(Taluk).filter(Taluk.district_id == d.id, Taluk.name_en == ne).first()
        if not t:
            t = Taluk(district_id=d.id, code=tcode, name_en=ne, name_ta=nt, is_demo=True)
            db.add(t)
            db.flush()
        c = db.query(Constituency).filter(Constituency.code == ccode).first()
        if not c:
            c = Constituency(district_id=d.id, taluk_id=t.id, code=ccode, constituency_type="ASSEMBLY", name_en=ne, name_ta=nt, is_demo=True)
            db.add(c)
            db.flush()
        if not db.query(Locality).filter(Locality.constituency_id == c.id, Locality.name_en == lname).first():
            db.add(Locality(constituency_id=c.id, taluk_id=t.id, name_en=lname, name_ta=lta, locality_type="WARD", pincode=pin, is_demo=True))
        const_map[ccode] = c

    # 6. Departments (DEMO)
    dept_seed = [
        ("WATER-DESK", "Water Supply & Drainage Desk", "குடிநீர் மற்றும் வடிகால் பிரிவு", "PARTY_COORDINATION"),
        ("ROADS-DESK", "Roads & Civic Infrastructure Desk", "சாலை மற்றும் உள்கட்டமைப்பு பிரிவு", "PARTY_COORDINATION"),
        ("HEALTH-DESK", "Public Health & Welfare Desk", "பொது சுகாதாரம் மற்றும் நலன் பிரிவு", "PARTY_COORDINATION"),
        ("EDU-DESK", "Education & Youth Assistance Desk", "கல்வி மற்றும் இளைஞர் உதவி பிரிவு", "PARTY_COORDINATION"),
        ("REV-REF", "Revenue & Land Records (External Referral)", "வருவாய் மற்றும் நிலப் பதிவுகள் (வெளித்துறை பரிந்துரை)", "EXTERNAL_GOVT_REFERRAL"),
        ("ELEC-DESK", "Power & Street Lighting Desk", "மின்சாரம் மற்றும் தெருவிளக்கு பிரிவு", "PARTY_COORDINATION"),
    ]
    dept_map: dict[str, Department] = {}
    for code, ne, nt, dtype in dept_seed:
        dept = db.query(Department).filter(Department.code == code).first()
        if not dept:
            dept = Department(code=code, name_en=ne, name_ta=nt, department_type=dtype, description="[DEMO] Configurable coordination desk", is_demo=True)
            db.add(dept)
            db.flush()
        dept_map[code] = dept

    # 7. Categories
    cat_seed = [
        ("WATER", "Drinking Water Supply", "குடிநீர் விநியோகம்", "WATER-DESK", 7),
        ("DRAINAGE", "Sewage & Drainage", "கழிவுநீர் மற்றும் வடிகால்", "WATER-DESK", 7),
        ("ROADS", "Road Repair & Potholes", "சாலை சீரமைப்பு", "ROADS-DESK", 15),
        ("STREETLIGHT", "Street Lights & Power", "தெருவிளக்கு மற்றும் மின்சாரம்", "ELEC-DESK", 3),
        ("HEALTH", "Healthcare & Sanitation", "சுகாதாரம் மற்றும் துப்புரவு", "HEALTH-DESK", 3),
        ("EDUCATION", "School & Scholarship Help", "பள்ளி மற்றும் கல்வி உதவி", "EDU-DESK", 15),
        ("PATTA", "Patta / Land Record Referral", "பட்டா / நில ஆவண பரிந்துரை", "REV-REF", 15),
    ]
    cat_map: dict[str, PetitionCategory] = {}
    for code, ne, nt, dcode, days in cat_seed:
        cat = db.query(PetitionCategory).filter(PetitionCategory.code == code).first()
        if not cat:
            cat = PetitionCategory(code=code, name_en=ne, name_ta=nt, default_department_id=dept_map[dcode].id, default_sla_days=days, is_demo=True)
            db.add(cat)
            db.flush()
        cat_map[code] = cat

    # 8. DEMO Role Accounts (Password: Demo@2026!)
    demo_pw = hash_password("Demo@2026!")
    demo_users_spec = [
        ("minister_demo", "minister.demo@tvkmakkalsevai.local", "[DEMO] Department Head A", "துறைத் தலைவர் A", ROLE_MINISTER, "WATER-DESK", "CHN", "AC-025", "Department Head (DEMO)"),
        ("coord_demo", "coordinator.demo@tvkmakkalsevai.local", "[DEMO] District Coordinator", "மாவட்ட ஒருங்கிணைப்பாளர்", ROLE_DISTRICT_COORDINATOR, None, "CHN", "AC-025", "Chennai District Coordinator (DEMO)"),
        ("member_demo", "member.demo@tvkmakkalsevai.local", "[DEMO] Field Party Member", "களப் பணி உறுப்பினர்", ROLE_PARTY_MEMBER, None, "CHN", "AC-025", "Ward Field Volunteer (DEMO)"),
        ("officer_demo", "officer.demo@tvkmakkalsevai.local", "[DEMO] Department Officer", "துறை அதிகாரி", ROLE_DEPARTMENT_OFFICER, "WATER-DESK", "CHN", "AC-025", "Grievance Officer (DEMO)"),
    ]
    user_map: dict[str, User] = {"admin": admin}
    for uname, email, fname, fname_ta, role_code, dcode, dist_code, ccode, desig in demo_users_spec:
        u = db.query(User).filter(User.email == email).first()
        if not u:
            u = User(
                username=uname,
                email=email,
                password_hash=demo_pw,
                full_name=fname,
                full_name_ta=fname_ta,
                mobile="9876543210",
                designation=desig,
                primary_role_code=role_code,
                department_id=dept_map[dcode].id if dcode else None,
                district_id=district_map[dist_code].id if dist_code else None,
                constituency_id=const_map[ccode].id if ccode else None,
                is_active=True,
                is_demo=True,
            )
            db.add(u)
            db.flush()
        user_map[uname] = u

    # Link head user & MinisterProfile (DEMO placeholder — no unverified real names)
    minister = user_map["minister_demo"]
    dept_map["WATER-DESK"].head_user_id = minister.id
    if not db.query(MinisterProfile).filter(MinisterProfile.user_id == minister.id).first():
        db.add(MinisterProfile(
            user_id=minister.id,
            department_id=dept_map["WATER-DESK"].id,
            designation_en="[DEMO] Head — Water Supply & Drainage Desk",
            designation_ta="[மாதிரி] தலைவர் — குடிநீர் மற்றும் வடிகால் பிரிவு",
            portfolio_note="Replace with verified authorized administrator configuration before production.",
            office_address="[DEMO] Party Central Grievance Office, Chennai",
            contact_email=minister.email,
            contact_phone="044-00000000",
            is_demo=True,
        ))

    # 9. Synthetic DEMO Petitions across all workflow statuses
    if db.query(Petition).count() > 0:
        db.commit()
        return

    now = datetime.now(timezone.utc)
    sample_petitions = [
        ("TVK-2026-00001", "Aravind Kumar (DEMO)", "9840111001", "WATER", "WATER-DESK", "CHN", "AC-025", "Irregular drinking water supply in Ward 173", "Residents have received drinking water only once every 5 days for the past three weeks. Physical letter submitted with 42 signatures.", "HIGH", "FIELD_VERIFICATION", -5, 2, False),
        ("TVK-2026-00002", "Meenakshi Sundaram (DEMO)", "9840111002", "ROADS", "ROADS-DESK", "CBE", "AC-118", "Severe pothole damage near Gandhipuram bus lane", "Heavy monsoon rain eroded the service lane creating accident risk for two-wheelers and school buses.", "URGENT", "FORWARDED_TO_DEPARTMENT", -8, -2, True),
        ("TVK-2026-00003", "Karthikeyan R (DEMO)", "9840111003", "STREETLIGHT", "ELEC-DESK", "MDU", "AC-192", "Non-functional LED streetlights on Villapuram Main Road", "12 consecutive streetlights have been out of service for 10 days causing safety concerns after sunset.", "CRITICAL", "IN_PROGRESS", -3, -1, True),
        ("TVK-2026-00004", "Lakshmi Narayanan (DEMO)", "9840111004", "HEALTH", "HEALTH-DESK", "TRY", "AC-139", "Fogging and sanitation drive requested in Thiruvanaikovil", "Stagnant water near storm drain leading to mosquito breeding. Citizen petition received at constituency office.", "HIGH", "RESOLVED", -12, 0, False),
        ("TVK-2026-00005", "Selvamani P (DEMO)", "9840111005", "PATTA", "REV-REF", "SLM", "AC-088", "Subdivision patta application delay referral request", "Citizen seeks formal referral follow-up letter to local revenue office for pending subdivision request.", "NORMAL", "ACTION_TAKEN", -10, 5, False),
        ("TVK-2026-00006", "Divya Bharathi (DEMO)", "9840111006", "DRAINAGE", "WATER-DESK", "CHN", "AC-016", "Underground sewage overflow near school gate", "Overflowing manhole outside primary school poses hygiene hazard to children during morning hours.", "CRITICAL", "ASSIGNED_TO_PARTY_MEMBER", -2, 0, False),
        ("TVK-2026-00007", "Murugesan V (DEMO)", "9840111007", "EDUCATION", "EDU-DESK", "CBE", "AC-118", "Additional classroom benches and drinking water purifier", "Parent-teacher petition requesting civic coordination support for government high school facility upgrade.", "NORMAL", "RECEIVED", -1, 14, False),
        ("TVK-2026-00008", "Revathi S (DEMO)", "9840111008", "WATER", "WATER-DESK", "CHN", "AC-025", "Contaminated pipeline water in Mandaveli 3rd Cross", "Morning supply carries murky odour. Physical water sample report enclosed in original petition envelope.", "URGENT", "UNDER_REVIEW", -2, 1, False),
        ("TVK-2026-00009", "Prakash Raj (DEMO)", "9840111009", "ROADS", "ROADS-DESK", "MDU", "AC-192", "Duplicate road digging compensation request", "Duplicate claim previously addressed under local municipal works order; flagged after verification.", "NORMAL", "REJECTED", -20, -5, False),
        ("TVK-2026-00010", "Anitha K (DEMO)", "9840111010", "HEALTH", "HEALTH-DESK", "SLM", "AC-088", "Primary health centre evening doctor availability", "Community petition signed by elderly residents requesting extended outpatient hours.", "HIGH", "RESOLUTION_REVIEW", -6, 1, False),
        ("TVK-2026-00011", "Suresh Babu (DEMO)", "9840111011", "DRAINAGE", "WATER-DESK", "TRY", "AC-139", "Stormwater drain desilting prior to northeast monsoon", "Blocked culvert near temple lane requires pre-monsoon desilting and slab replacement.", "NORMAL", "RESOLVED", -25, -10, False),
        ("TVK-2026-00012", "Kavitha M (DEMO)", "9840111012", "STREETLIGHT", "ELEC-DESK", "CHN", "AC-025", "High-mast lamp installation request at community park", "Evening walkers requested improved illumination at Mandaveli neighbourhood park entrance.", "NORMAL", "RESOLVED", -35, -20, False),
    ]

    for ref, cname, mobile, cat_c, dept_c, dist_c, const_c, subj, desc, prio, stat, recv_offset, due_offset, overdue in sample_petitions:
        cit = Citizen(
            full_name=cname,
            mobile=mobile,
            village_town=const_map[const_c].name_en,
            district_id=district_map[dist_c].id,
            constituency_id=const_map[const_c].id,
            pincode="600028" if dist_c == "CHN" else "641012",
            is_demo=True,
            created_by=user_map["officer_demo"].id,
        )
        db.add(cit)
        db.flush()

        recv_dt = date.today() + timedelta(days=recv_offset)
        due_dt = now + timedelta(days=due_offset)
        p = Petition(
            reference_no=ref,
            citizen_id=cit.id,
            category_id=cat_map[cat_c].id,
            department_id=dept_map[dept_c].id,
            district_id=district_map[dist_c].id,
            constituency_id=const_map[const_c].id,
            subject=subj,
            description=desc,
            received_date=recv_dt,
            received_location="Constituency Grievance Office (DEMO)",
            received_by_name=user_map["officer_demo"].full_name,
            petition_source="IN_PERSON_OFFICE",
            priority=prio,
            status=stat,
            due_date=due_dt,
            sla_days_applied=15 if prio == "NORMAL" else (7 if prio == "HIGH" else (3 if prio == "URGENT" else 1)),
            is_overdue=overdue,
            rejection_reason="Duplicate petition verified against municipal works record." if stat == "REJECTED" else None,
            resolution_summary="Issue verified and resolved via coordination follow-up." if stat == "RESOLVED" else None,
            registered_by=user_map["officer_demo"].id,
            current_minister_id=minister.id if dept_c == "WATER-DESK" else None,
            current_coordinator_id=user_map["coord_demo"].id if dist_c == "CHN" else None,
            current_party_member_id=user_map["member_demo"].id if stat in {"ASSIGNED_TO_PARTY_MEMBER", "FIELD_VERIFICATION"} else None,
            current_officer_id=user_map["officer_demo"].id,
            current_assignee_id=user_map["member_demo"].id if stat in {"ASSIGNED_TO_PARTY_MEMBER", "FIELD_VERIFICATION"} else user_map["officer_demo"].id,
            submitted_at=now + timedelta(days=recv_offset),
            resolved_at=now - timedelta(days=1) if stat == "RESOLVED" else None,
            closed_at=now - timedelta(days=1) if stat in {"RESOLVED", "REJECTED"} else None,
            is_demo=True,
        )
        db.add(p)
        db.flush()

        db.add(PetitionStatusHistory(
            petition_id=p.id, from_status="DRAFT", to_status="RECEIVED",
            changed_by_user_id=user_map["officer_demo"].id,
            remarks="[DEMO] Physical letter received and scanned at office desk.",
            created_at=now + timedelta(days=recv_offset),
            is_demo=True,
        ))
        if stat != "RECEIVED":
            db.add(PetitionStatusHistory(
                petition_id=p.id, from_status="RECEIVED", to_status=stat,
                changed_by_user_id=minister.id,
                remarks=f"[DEMO] Workflow progressed to {stat}.",
                created_at=now + timedelta(days=recv_offset + 1),
                is_demo=True,
            ))

        if stat in {"ASSIGNED_TO_PARTY_MEMBER", "FIELD_VERIFICATION"}:
            db.add(PetitionAssignment(
                petition_id=p.id, assigned_to_user_id=user_map["member_demo"].id,
                assigned_role_code=ROLE_PARTY_MEMBER, assigned_by_user_id=user_map["coord_demo"].id,
                department_id=p.department_id, due_date=due_dt, priority=prio,
                instructions="[DEMO] Visit locality, photograph site condition, and record citizen feedback.",
                is_demo=True,
            ))

        if stat == "FIELD_VERIFICATION":
            db.add(FieldVerificationReport(
                petition_id=p.id, submitted_by_user_id=user_map["member_demo"].id,
                visit_date=date.today() - timedelta(days=1),
                location_details="Ward 173, Cross Street Junction (DEMO)",
                findings="[DEMO] Confirmed low water pressure across 18 households during scheduled morning supply.",
                citizen_feedback="Residents request restored daily alternate-street pumping schedule.",
                recommendation="FORWARD_TO_DEPARTMENT", verification_status="SUBMITTED", is_demo=True,
            ))

        if stat in {"ACTION_TAKEN", "RESOLUTION_REVIEW", "RESOLVED"}:
            db.add(ActionTakenReport(
                petition_id=p.id, submitted_by_user_id=user_map["officer_demo"].id,
                department_id=p.department_id, action_date=date.today() - timedelta(days=1),
                action_summary="[DEMO] Field work coordinated and documented",
                action_details="[DEMO] Follow-up letter delivered and completion verified with local residents.",
                outcome="COMPLETED" if stat == "RESOLVED" else "READY_FOR_REVIEW",
                review_status="APPROVED" if stat == "RESOLVED" else "PENDING_REVIEW", is_demo=True,
            ))

        if dept_c == "REV-REF":
            db.add(DepartmentReferral(
                petition_id=p.id, from_department_id=dept_map["REV-REF"].id,
                referral_type="EXTERNAL_GOVT_REFERRAL",
                external_authority_name="[DEMO] Tahsildar Office — Salem West",
                external_letter_ref_no="TVK-REF/2026/001",
                referred_date=date.today() - timedelta(days=3),
                referred_by_user_id=user_map["officer_demo"].id,
                response_status="IN_PROCESS",
                remarks="[DEMO] Formal party coordination referral sent; statutory authority rests with govt office.",
                is_demo=True,
            ))

        if overdue:
            db.add(Escalation(
                petition_id=p.id, escalated_by_user_id=admin.id, escalated_to_user_id=minister.id,
                escalation_level=1, reason="[DEMO] Configured SLA deadline breached — escalated for urgent review.",
                status="OPEN", is_demo=True,
            ))

        db.add(PetitionRemark(
            petition_id=p.id, author_user_id=minister.id, remark_type="OFFICIAL",
            content="[DEMO] Track citizen communication carefully and upload supporting documents.",
            is_demo=True,
        ))

    # Demo notifications
    for u in [admin, minister, user_map["coord_demo"], user_map["member_demo"], user_map["officer_demo"]]:
        db.add(Notification(
            user_id=u.id, notification_type="SYSTEM_DEMO",
            title_en="Welcome to TVK Makkal Sevai (DEMO)",
            title_ta="த.வெ.க மக்கள் சேவைக்கு வரவேற்கிறோம் (மாதிரி)",
            message_en="Synthetic demo records are loaded for testing. Review overdue SLA alerts in your dashboard.",
            message_ta="சோதனைக்காக மாதிரி தரவுகள் ஏற்றப்பட்டுள்ளன. காலாவதியான மனுக்களை டாஷ்போர்டில் பார்க்கவும்.",
            is_demo=True,
        ))

    db.add(AuditLog(
        user_id=admin.id, actor_email=admin.email, actor_role=admin.primary_role_code,
        action="SYSTEM_SEED_DEMO", entity_type="system", new_value={"records": len(sample_petitions)},
        is_demo=True,
    ))
    db.commit()
