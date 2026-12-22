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
    PetitionDocument,
    PetitionRemark,
    PetitionStatusHistory,
)


def _ensure_core(db: Session) -> User:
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
                is_demo=False,
            )
            db.add(admin)
        db.flush()
    return admin


def seed_demo_dataset(db: Session, actor: User | None = None) -> dict:
    """
    Safely imports a rich, professional, CLEARLY LABELED [DEMO] dataset
    (8 districts, 6 departments, 8 categories, 4 demo staff roles, 36 realistic
    petitions spread across 6 months & all workflow statuses, verifications,
    action-taken reports, external referrals, escalations, and notifications).
    Idempotent — never duplicates records if already present.
    """
    admin = actor or _ensure_core(db)

    existing_demo = db.query(Petition).filter(Petition.is_demo.is_(True), Petition.deleted_at.is_(None)).count()
    if existing_demo > 0:
        return {"status": "already_loaded", "demo_petitions": existing_demo}

    # Districts (DEMO)
    districts_seed = [
        ("CHN", "Chennai", "சென்னை"),
        ("CBE", "Coimbatore", "கோயம்புத்தூர்"),
        ("MDU", "Madurai", "மதுரை"),
        ("TRY", "Tiruchirappalli", "திருச்சிராப்பள்ளி"),
        ("SLM", "Salem", "சேலம்"),
        ("TVL", "Tirunelveli", "திருநெல்வேலி"),
        ("ERD", "Erode", "ஈரோடு"),
        ("TNJ", "Thanjavur", "தஞ்சாவூர்"),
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
        ("TVL", "TVL-CTY", "Tirunelveli", "திருநெல்வேலி", "AC-224", "Palayamkottai", "பாளையங்கோட்டை", "627002"),
        ("ERD", "ERD-EST", "Erode East", "ஈரோடு கிழக்கு", "AC-098", "Perundurai Road", "பெருந்துறை சாலை", "638011"),
        ("TNJ", "TNJ-CTY", "Thanjavur", "தஞ்சாவூர்", "AC-174", "Medical College Rd", "மருத்துவ கல்லூரி சாலை", "613004"),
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

    # Departments (DEMO — clearly separating party coordination desks vs external govt referrals)
    dept_seed = [
        ("WATER-DESK", "Water Supply & Drainage", "குடிநீர் மற்றும் வடிகால் பிரிவு", "PARTY_COORDINATION"),
        ("ROADS-DESK", "Roads & Civic Works", "சாலை மற்றும் நகராட்சி பணிகள்", "PARTY_COORDINATION"),
        ("ELEC-DESK", "Power & Street Lighting", "மின்சாரம் மற்றும் தெருவிளக்கு", "PARTY_COORDINATION"),
        ("HEALTH-DESK", "Public Health & Sanitation", "பொது சுகாதாரம் மற்றும் துப்புரவு", "PARTY_COORDINATION"),
        ("EDU-DESK", "Education & Youth Support", "கல்வி மற்றும் இளைஞர் உதவி", "PARTY_COORDINATION"),
        ("REV-REF", "Revenue & Land Records (External)", "வருவாய் மற்றும் நில ஆவணங்கள் (வெளித்துறை)", "EXTERNAL_GOVT_REFERRAL"),
    ]
    dept_map: dict[str, Department] = {}
    for code, ne, nt, dtype in dept_seed:
        dept = db.query(Department).filter(Department.code == code).first()
        if not dept:
            dept = Department(code=code, name_en=ne, name_ta=nt, department_type=dtype, description="[DEMO] Sample configurable desk", is_demo=True)
            db.add(dept)
            db.flush()
        dept_map[code] = dept

    # Categories
    cat_seed = [
        ("WATER", "Drinking Water", "குடிநீர் விநியோகம்", "WATER-DESK", 7),
        ("DRAINAGE", "Sewage & Drainage", "கழிவுநீர் வடிகால்", "WATER-DESK", 7),
        ("ROADS", "Roads & Bridges", "சாலை மற்றும் பாலம்", "ROADS-DESK", 15),
        ("STREETLIGHT", "Electricity & Lights", "மின்சாரம் மற்றும் விளக்கு", "ELEC-DESK", 3),
        ("HEALTH", "Healthcare", "சுகாதாரம்", "HEALTH-DESK", 3),
        ("EDUCATION", "Education", "கல்வி", "EDU-DESK", 15),
        ("PATTA", "Revenue & Land", "பட்டா / நில ஆவணம்", "REV-REF", 15),
        ("WELFARE", "Civic Welfare", "மக்கள் நலன்", "HEALTH-DESK", 10),
    ]
    cat_map: dict[str, PetitionCategory] = {}
    for code, ne, nt, dcode, days in cat_seed:
        cat = db.query(PetitionCategory).filter(PetitionCategory.code == code).first()
        if not cat:
            cat = PetitionCategory(code=code, name_en=ne, name_ta=nt, default_department_id=dept_map[dcode].id, default_sla_days=days, is_demo=True)
            db.add(cat)
            db.flush()
        cat_map[code] = cat

    # DEMO Role Accounts (Password: Demo@2026!) — placeholder titles, no unverified politician names
    demo_pw = hash_password("Demo@2026!")
    demo_users_spec = [
        ("minister_demo", "minister.demo@tvkmakkalsevai.local", "Department Head (DEMO)", "துறைத் தலைவர் (மாதிரி)", ROLE_MINISTER, "WATER-DESK", "CHN", "AC-025", "Public Grievance Head (DEMO)"),
        ("coord_demo", "coordinator.demo@tvkmakkalsevai.local", "District Coordinator (DEMO)", "மாவட்ட ஒருங்கிணைப்பாளர் (மாதிரி)", ROLE_DISTRICT_COORDINATOR, None, "CHN", "AC-025", "Chennai District Coordinator (DEMO)"),
        ("member_demo", "member.demo@tvkmakkalsevai.local", "Field Party Member (DEMO)", "களப் பணி உறுப்பினர் (மாதிரி)", ROLE_PARTY_MEMBER, None, "CHN", "AC-025", "Ward Field Volunteer (DEMO)"),
        ("officer_demo", "officer.demo@tvkmakkalsevai.local", "Grievance Officer (DEMO)", "துறை அதிகாரி (மாதிரி)", ROLE_DEPARTMENT_OFFICER, "WATER-DESK", "CHN", "AC-025", "Department Officer (DEMO)"),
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
                mobile="9840000100",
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

    minister = user_map["minister_demo"]
    dept_map["WATER-DESK"].head_user_id = minister.id
    if not db.query(MinisterProfile).filter(MinisterProfile.user_id == minister.id).first():
        db.add(MinisterProfile(
            user_id=minister.id,
            department_id=dept_map["WATER-DESK"].id,
            designation_en="Department Head — Water Supply & Drainage [DEMO]",
            designation_ta="துறைத் தலைவர் — குடிநீர் மற்றும் வடிகால் [மாதிரி]",
            portfolio_note="DEMO placeholder profile. Replace with verified authorized data before live operations.",
            office_address="[DEMO] Central Grievance Coordination Office, Chennai",
            contact_email=minister.email,
            contact_phone="044-00000000",
            is_demo=True,
        ))

    # 36 Professional Realistic [DEMO] Petitions spread across 6 months & all statuses
    now = datetime.now(timezone.utc)
    records = [
        # (idx, citizen, mobile, cat, dept, dist, const, subject, desc, priority, status, days_ago, due_offset, overdue)
        (1, "Aravind Kumar [DEMO]", "9840111001", "WATER", "WATER-DESK", "CHN", "AC-025", "Irregular drinking water supply in Ward 173", "Residents receive piped drinking water only once every 5 days. Signed physical petition with 42 households attached.", "HIGH", "FIELD_VERIFICATION", 5, 2, False),
        (2, "Meenakshi Sundaram [DEMO]", "9840111002", "ROADS", "ROADS-DESK", "CBE", "AC-118", "Severe pothole damage near Gandhipuram bus lane", "Monsoon rain eroded service road creating daily safety hazard for commuters and school buses.", "URGENT", "FORWARDED_TO_DEPARTMENT", 11, -3, True),
        (3, "Karthikeyan R [DEMO]", "9840111003", "STREETLIGHT", "ELEC-DESK", "MDU", "AC-192", "Non-functional LED streetlights on Villapuram Main Rd", "12 consecutive streetlights out of service for 10 days causing safety issues after sunset.", "CRITICAL", "IN_PROGRESS", 6, -2, True),
        (4, "Lakshmi Narayanan [DEMO]", "9840111004", "HEALTH", "HEALTH-DESK", "TRY", "AC-139", "Fogging and sanitation drive at Thiruvanaikovil", "Stagnant water near storm drain leading to mosquito breeding. Verified and completed.", "HIGH", "RESOLVED", 18, -8, False),
        (5, "Selvamani P [DEMO]", "9840111005", "PATTA", "REV-REF", "SLM", "AC-088", "Subdivision patta application delay referral", "Citizen requested formal follow-up referral letter to Taluk Revenue Office.", "NORMAL", "ACTION_TAKEN", 12, 3, False),
        (6, "Divya Bharathi [DEMO]", "9840111006", "DRAINAGE", "WATER-DESK", "CHN", "AC-016", "Underground sewage overflow outside primary school", "Overflowing manhole near school gate posing serious hygiene hazard during morning hours.", "CRITICAL", "ASSIGNED_TO_PARTY_MEMBER", 2, -1, True),
        (7, "Murugesan V [DEMO]", "9840111007", "EDUCATION", "EDU-DESK", "CBE", "AC-118", "Classroom benches & RO purifier for Govt High School", "Parent-teacher petition requesting civic facility coordination support for 420 students.", "NORMAL", "RECEIVED", 1, 14, False),
        (8, "Revathi S [DEMO]", "9840111008", "WATER", "WATER-DESK", "CHN", "AC-025", "Contaminated morning water supply — Mandaveli 3rd Cross", "Pipeline water carries murky odour; physical test report enclosed inside original petition.", "URGENT", "UNDER_REVIEW", 3, 1, False),
        (9, "Prakash Raj [DEMO]", "9840111009", "ROADS", "ROADS-DESK", "MDU", "AC-192", "Duplicate road resurfacing compensation claim", "Flagged as duplicate after verifying existing municipal works order completion.", "NORMAL", "REJECTED", 24, -9, False),
        (10, "Anitha K [DEMO]", "9840111010", "HEALTH", "HEALTH-DESK", "SLM", "AC-088", "Evening doctor availability at Primary Health Centre", "Petition signed by senior citizens requesting extended outpatient clinic hours.", "HIGH", "RESOLUTION_REVIEW", 7, 2, False),
        (11, "Suresh Babu [DEMO]", "9840111011", "DRAINAGE", "WATER-DESK", "TRY", "AC-139", "Stormwater culvert desilting before monsoon", "Blocked drain near temple lane cleared and slab cover replaced.", "NORMAL", "RESOLVED", 32, -17, False),
        (12, "Kavitha M [DEMO]", "9840111012", "STREETLIGHT", "ELEC-DESK", "CHN", "AC-025", "High-mast lamp installation at community park", "Evening walkers requested improved illumination at neighbourhood park entrance.", "NORMAL", "RESOLVED", 42, -27, False),
        (13, "Balasubramanian N [DEMO]", "9840111013", "ROADS", "ROADS-DESK", "TVL", "AC-224", "Broken culvert bridge approach — Palayamkottai", "Narrow bridge edge damaged during heavy rains affecting ambulance access.", "URGENT", "FORWARDED_TO_DEPARTMENT", 9, -2, True),
        (14, "Vasanthi Devi [DEMO]", "9840111014", "WATER", "WATER-DESK", "ERD", "AC-098", "Low water pressure in elevated tank zone B", "Last-mile households receiving insufficient pressure during peak morning pumping.", "HIGH", "IN_PROGRESS", 8, 1, False),
        (15, "Senthil Nathan [DEMO]", "9840111015", "EDUCATION", "EDU-DESK", "TNJ", "AC-174", "Scholarship renewal verification assistance", "First-generation college students seeking documentation guidance for renewal.", "NORMAL", "RESOLVED", 48, -33, False),
        (16, "Geetha Ramesh [DEMO]", "9840111016", "WELFARE", "HEALTH-DESK", "CHN", "AC-016", "Old-age pension disbursement delay follow-up", "Three elderly beneficiaries reported 2-month pending credit; verification initiated.", "HIGH", "FIELD_VERIFICATION", 4, 3, False),
        (17, "Nagarajan T [DEMO]", "9840111017", "STREETLIGHT", "ELEC-DESK", "CBE", "AC-118", "Frequent low-voltage fluctuation in residential layout", "Residents requested transformer load inspection after appliance damage.", "URGENT", "ACTION_TAKEN", 14, -4, True),
        (18, "Deepika S [DEMO]", "9840111018", "ROADS", "ROADS-DESK", "SLM", "AC-088", "Speed breaker & zebra crossing near college gate", "Student petition seeking pedestrian safety markings at busy junction.", "HIGH", "RESOLVED", 56, -41, False),
        (19, "Mohanraj G [DEMO]", "9840111019", "PATTA", "REV-REF", "TVL", "AC-224", "Joint patta name correction referral letter", "Submitted scanned land deed copy requesting referral to revenue inspector.", "NORMAL", "FORWARDED_TO_DEPARTMENT", 10, 5, False),
        (20, "Saranya P [DEMO]", "9840111020", "HEALTH", "HEALTH-DESK", "ERD", "AC-098", "Weekly garbage collection irregularity in Ward 14", "Overflowing collection bins reported near vegetable market entrance.", "HIGH", "IN_PROGRESS", 5, 2, False),
        (21, "Rajeshwaran K [DEMO]", "9840111021", "WATER", "WATER-DESK", "TNJ", "AC-174", "Handpump repair in agricultural colony", "Primary borewell pump non-functional for 12 days; spare valve awaited.", "URGENT", "RECEIVED", 2, 1, False),
        (22, "Priyadharshini M [DEMO]", "9840111022", "EDUCATION", "EDU-DESK", "MDU", "AC-192", "Additional library books & study room fans", "Youth association petition supporting competitive exam aspirants.", "NORMAL", "UNDER_REVIEW", 6, 9, False),
        (23, "Dhanapal R [DEMO]", "9840111023", "DRAINAGE", "WATER-DESK", "CHN", "AC-025", "Desilting of open rainwater channel", "Completed pre-monsoon clearance across 450 metres.", "HIGH", "RESOLVED", 68, -53, False),
        (24, "Usha Rani [DEMO]", "9840111024", "STREETLIGHT", "ELEC-DESK", "TRY", "AC-139", "Replace corroded lamp post near bus shelter", "Leaning iron pole replaced with galvanized mast safely.", "CRITICAL", "RESOLVED", 75, -70, False),
        (25, "Vigneshwaran S [DEMO]", "9840111025", "ROADS", "ROADS-DESK", "CHN", "AC-016", "Footpath slab restoration along market street", "Broken paver blocks impeding senior citizen movement.", "NORMAL", "RESOLVED", 84, -69, False),
        (26, "Chitra Devi [DEMO]", "9840111026", "WELFARE", "HEALTH-DESK", "CBE", "AC-118", "Clean drinking water kiosk near public bus stand", "Community proposal for maintenance restoration of RO dispensing unit.", "NORMAL", "RESOLVED", 95, -80, False),
        (27, "Gopinath A [DEMO]", "9840111027", "PATTA", "REV-REF", "TNJ", "AC-174", "Boundary survey delay referral request", "Pending survey notice attached; forwarded for external office follow-up.", "NORMAL", "IN_PROGRESS", 13, 2, False),
        (28, "Tamilarasi B [DEMO]", "9840111028", "WATER", "WATER-DESK", "MDU", "AC-192", "New overhead tank feeder pipeline request", "Extended housing lane lacking municipal tap connection.", "HIGH", "ASSIGNED_TO_PARTY_MEMBER", 3, 4, False),
        (29, "Manikandan L [DEMO]", "9840111029", "ROADS", "ROADS-DESK", "ERD", "AC-098", "Patchwork completed on school approach road", "Hot-mix resurfacing completed after ward inspection.", "HIGH", "RESOLVED", 112, -100, False),
        (30, "Subhashini K [DEMO]", "9840111030", "EDUCATION", "EDU-DESK", "TVL", "AC-224", "Computer lab UPS battery replacement request", "Govt higher secondary school lab power backup restored.", "NORMAL", "RESOLVED", 125, -110, False),
        (31, "Ramesh Kumar [DEMO]", "9840111031", "STREETLIGHT", "ELEC-DESK", "SLM", "AC-088", "Timer switch fault keeping lights off at dawn", "Automatic feeder panel repaired and verified across 3 streets.", "HIGH", "RESOLVED", 138, -125, False),
        (32, "Nithya Priya [DEMO]", "9840111032", "HEALTH", "HEALTH-DESK", "CHN", "AC-025", "Stray animal vaccination camp request", "Coordinated welfare camp completed with resident association.", "NORMAL", "RESOLVED", 148, -135, False),
        (33, "Kavin Raj [DEMO]", "9840111033", "ROADS", "ROADS-DESK", "TRY", "AC-139", "Unauthorized speed bump complaint (insufficient details)", "Returned/rejected pending location sketch and citizen contact confirmation.", "NORMAL", "REJECTED", 40, -25, False),
        (34, "Hemalatha D [DEMO]", "9840111034", "DRAINAGE", "WATER-DESK", "CBE", "AC-118", "Blocked sewer line near cooperative apartments", "Jetting machine clearance scheduled with ward coordinator.", "URGENT", "RESOLUTION_REVIEW", 6, 1, False),
        (35, "Arjunan V [DEMO]", "9840111035", "WELFARE", "HEALTH-DESK", "TVL", "AC-224", "Disabled-friendly ramp at community hall entrance", "Design estimate verified and handed to civic desk.", "HIGH", "ACTION_TAKEN", 15, -2, True),
        (36, "Sangeetha R [DEMO]", "9840111036", "STREETLIGHT", "ELEC-DESK", "ERD", "AC-098", "New pole lighting near rural bus stop", "Evening commuters reported zero lighting along 200m approach stretch.", "NORMAL", "RECEIVED", 1, 14, False),
    ]

    created_count = 0
    for idx, cname, mobile, cat_c, dept_c, dist_c, const_c, subj, desc, prio, stat, days_ago, due_offset, overdue in records:
        ref = f"TVK-2026-{idx:05d}"
        if db.query(Petition).filter(Petition.reference_no == ref).first():
            continue

        cit = Citizen(
            full_name=cname,
            mobile=mobile,
            village_town=const_map[const_c].name_en,
            district_id=district_map[dist_c].id,
            constituency_id=const_map[const_c].id,
            pincode="600028" if dist_c == "CHN" else ("641012" if dist_c == "CBE" else "625012"),
            is_demo=True,
            created_by=user_map["officer_demo"].id,
        )
        db.add(cit)
        db.flush()

        recv_dt = date.today() - timedelta(days=days_ago)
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
            received_location=f"{district_map[dist_c].name_en} Grievance Office [DEMO]",
            received_by_name=user_map["officer_demo"].full_name,
            petition_source="IN_PERSON_OFFICE" if idx % 3 != 0 else "CONSTITUENCY_CAMP",
            priority=prio,
            status=stat,
            due_date=due_dt,
            sla_days_applied=15 if prio == "NORMAL" else (7 if prio == "HIGH" else (3 if prio == "URGENT" else 1)),
            is_overdue=overdue and stat not in {"RESOLVED", "REJECTED"},
            rejection_reason="[DEMO] Insufficient supporting details / duplicate record verified." if stat == "REJECTED" else None,
            resolution_summary="[DEMO] Field work verified and issue resolved with citizen confirmation." if stat == "RESOLVED" else None,
            registered_by=user_map["officer_demo"].id,
            current_minister_id=minister.id if dept_c == "WATER-DESK" else None,
            current_coordinator_id=user_map["coord_demo"].id if dist_c == "CHN" else None,
            current_party_member_id=user_map["member_demo"].id if stat in {"ASSIGNED_TO_PARTY_MEMBER", "FIELD_VERIFICATION"} else None,
            current_officer_id=user_map["officer_demo"].id,
            current_assignee_id=user_map["member_demo"].id if stat in {"ASSIGNED_TO_PARTY_MEMBER", "FIELD_VERIFICATION"} else user_map["officer_demo"].id,
            submitted_at=now - timedelta(days=days_ago),
            resolved_at=now - timedelta(days=max(1, days_ago - 6)) if stat == "RESOLVED" else None,
            closed_at=now - timedelta(days=max(1, days_ago - 6)) if stat in {"RESOLVED", "REJECTED"} else None,
            is_demo=True,
        )
        db.add(p)
        db.flush()
        created_count += 1

        db.add(PetitionStatusHistory(
            petition_id=p.id, from_status="DRAFT", to_status="RECEIVED",
            changed_by_user_id=user_map["officer_demo"].id,
            remarks="[DEMO] Physical letter received and scanned at office desk.",
            created_at=now - timedelta(days=days_ago),
            is_demo=True,
        ))
        if stat != "RECEIVED":
            db.add(PetitionStatusHistory(
                petition_id=p.id, from_status="RECEIVED", to_status=stat,
                changed_by_user_id=minister.id,
                remarks=f"[DEMO] Workflow updated to {stat.replace('_', ' ').title()}.",
                created_at=now - timedelta(days=max(0, days_ago - 1)),
                is_demo=True,
            ))

        if stat in {"ASSIGNED_TO_PARTY_MEMBER", "FIELD_VERIFICATION"}:
            db.add(PetitionAssignment(
                petition_id=p.id, assigned_to_user_id=user_map["member_demo"].id,
                assigned_role_code=ROLE_PARTY_MEMBER, assigned_by_user_id=user_map["coord_demo"].id,
                department_id=p.department_id, due_date=due_dt, priority=prio,
                instructions="[DEMO] Visit location, capture photo evidence, and log citizen feedback.",
                is_demo=True,
            ))

        if stat == "FIELD_VERIFICATION":
            db.add(FieldVerificationReport(
                petition_id=p.id, submitted_by_user_id=user_map["member_demo"].id,
                visit_date=date.today() - timedelta(days=1),
                location_details=f"{const_map[const_c].name_en} [DEMO]",
                findings="[DEMO] Site condition inspected; grievance confirmed genuine by local residents.",
                citizen_feedback="Residents appreciate prompt follow-up and requested timeline update.",
                recommendation="FORWARD_TO_DEPARTMENT", verification_status="SUBMITTED", is_demo=True,
            ))

        if stat in {"ACTION_TAKEN", "RESOLUTION_REVIEW", "RESOLVED"}:
            db.add(ActionTakenReport(
                petition_id=p.id, submitted_by_user_id=user_map["officer_demo"].id,
                department_id=p.department_id, action_date=date.today() - timedelta(days=max(1, days_ago // 3)),
                action_summary="[DEMO] Coordination completed and evidence recorded",
                action_details="[DEMO] Follow-up completed with field team and citizen acknowledgement logged.",
                outcome="COMPLETED" if stat == "RESOLVED" else "READY_FOR_REVIEW",
                review_status="APPROVED" if stat == "RESOLVED" else "PENDING_REVIEW", is_demo=True,
            ))

        if dept_c == "REV-REF":
            db.add(DepartmentReferral(
                petition_id=p.id, from_department_id=dept_map["REV-REF"].id,
                referral_type="EXTERNAL_GOVT_REFERRAL",
                external_authority_name=f"[DEMO] Taluk Revenue Office — {district_map[dist_c].name_en}",
                external_letter_ref_no=f"TVK-REF/2026/{idx:03d}",
                referred_date=recv_dt + timedelta(days=2),
                referred_by_user_id=user_map["officer_demo"].id,
                response_status="IN_PROCESS",
                remarks="[DEMO] Formal referral letter sent; statutory authority remains with govt office.",
                is_demo=True,
            ))

        if overdue and stat not in {"RESOLVED", "REJECTED"}:
            db.add(Escalation(
                petition_id=p.id, escalated_by_user_id=admin.id, escalated_to_user_id=minister.id,
                escalation_level=1, reason="[DEMO] Configured SLA deadline breached — escalated for urgent review.",
                status="OPEN", is_demo=True,
            ))

        if idx <= 12:
            db.add(PetitionRemark(
                petition_id=p.id, author_user_id=minister.id, remark_type="OFFICIAL",
                content="[DEMO] Monitor SLA timeline carefully and notify coordinator upon update.",
                is_demo=True,
            ))

    # Notifications for Super Admin & demo accounts
    for u in [admin, minister, user_map["coord_demo"], user_map["member_demo"], user_map["officer_demo"]]:
        db.add(Notification(
            user_id=u.id, notification_type="SYSTEM_DEMO",
            title_en="Professional [DEMO] dataset imported",
            title_ta="மாதிரி [DEMO] தரவுகள் வெற்றிகரமாக ஏற்றப்பட்டன",
            message_en="36 realistic [DEMO] petitions are loaded across 8 districts and 6 departments. You can clear them anytime in System Settings.",
            message_ta="8 மாவட்டங்கள் மற்றும் 6 துறைகளில் 36 மாதிரி மனுக்கள் ஏற்றப்பட்டுள்ளன.",
            is_demo=True,
        ))

    db.add(AuditLog(
        user_id=admin.id, actor_email=admin.email, actor_role=admin.primary_role_code,
        action="SYSTEM_SEED_DEMO", entity_type="system",
        new_value={"petitions_created": created_count, "note": "Clearly labeled DEMO dataset"},
        is_demo=True,
    ))
    db.commit()
    return {"status": "seeded", "demo_petitions_created": created_count}


def clear_demo_dataset(db: Session, actor: User) -> dict:
    """Removes ONLY records flagged is_demo=True, leaving all real operational records untouched."""
    deleted_petitions = db.query(Petition).filter(Petition.is_demo.is_(True)).all()
    count = len(deleted_petitions)
    for p in deleted_petitions:
        db.query(PetitionDocument).filter(PetitionDocument.petition_id == p.id).delete(synchronize_session=False)
        db.query(PetitionAssignment).filter(PetitionAssignment.petition_id == p.id).delete(synchronize_session=False)
        db.query(FieldVerificationReport).filter(FieldVerificationReport.petition_id == p.id).delete(synchronize_session=False)
        db.query(ActionTakenReport).filter(ActionTakenReport.petition_id == p.id).delete(synchronize_session=False)
        db.query(PetitionRemark).filter(PetitionRemark.petition_id == p.id).delete(synchronize_session=False)
        db.query(DepartmentReferral).filter(DepartmentReferral.petition_id == p.id).delete(synchronize_session=False)
        db.query(Escalation).filter(Escalation.petition_id == p.id).delete(synchronize_session=False)
        db.query(Notification).filter(Notification.petition_id == p.id).delete(synchronize_session=False)
        db.delete(p)
    db.flush()
    db.query(Citizen).filter(Citizen.is_demo.is_(True)).delete(synchronize_session=False)
    db.query(Notification).filter(Notification.is_demo.is_(True)).delete(synchronize_session=False)
    # Note: audit_logs and petition_status_history remain immutable append-only records

    db.add(AuditLog(
        user_id=actor.id, actor_email=actor.email, actor_role=actor.primary_role_code,
        action="SYSTEM_CLEAR_DEMO", entity_type="system",
        new_value={"demo_petitions_removed": count}, is_demo=False,
    ))
    db.commit()
    return {"status": "cleared", "demo_petitions_removed": count}


def seed_database(db: Session) -> None:
    admin = _ensure_core(db)
    if settings.DEMO_MODE:
        seed_demo_dataset(db, actor=admin)
    else:
        db.commit()
