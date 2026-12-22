export type RoleCode =
  | "SUPER_ADMIN"
  | "MINISTER"
  | "PARTY_MEMBER"
  | "DISTRICT_COORDINATOR"
  | "DEPARTMENT_OFFICER";

export type Priority = "NORMAL" | "HIGH" | "URGENT" | "CRITICAL";

export type PetitionStatus =
  | "DRAFT"
  | "RECEIVED"
  | "UNDER_REVIEW"
  | "ASSIGNED_TO_PARTY_MEMBER"
  | "FIELD_VERIFICATION"
  | "FORWARDED_TO_DEPARTMENT"
  | "IN_PROGRESS"
  | "ACTION_TAKEN"
  | "RESOLUTION_REVIEW"
  | "RESOLVED"
  | "REJECTED"
  | "RETURNED_FOR_CORRECTION"
  | "ADDITIONAL_INFO_REQUIRED"
  | "ON_HOLD"
  | "REOPENED";

export interface UserSummary {
  id: string;
  username: string;
  email: string;
  full_name: string;
  full_name_ta?: string | null;
  mobile?: string | null;
  designation?: string | null;
  primary_role_code: RoleCode;
  department_id?: string | null;
  department_name?: string | null;
  district_id?: string | null;
  district_name?: string | null;
  constituency_id?: string | null;
  constituency_name?: string | null;
  preferred_language: "en" | "ta";
  is_active: boolean;
  is_demo: boolean;
  last_login_at?: string | null;
}

export interface PetitionListItem {
  id: string;
  reference_no: string;
  citizen_name: string;
  citizen_mobile: string;
  subject: string;
  category_name?: string | null;
  department_id: string;
  department_name?: string | null;
  district_name?: string | null;
  constituency_name?: string | null;
  priority: Priority;
  status: PetitionStatus;
  received_date: string;
  due_date?: string | null;
  is_overdue: boolean;
  assigned_officer_name?: string | null;
  document_count: number;
  is_demo: boolean;
  created_at: string;
}

export interface PetitionDetail {
  id: string;
  reference_no: string;
  citizen: {
    id?: string;
    full_name: string;
    mobile: string;
    alternate_mobile?: string | null;
    email?: string | null;
    door_number?: string | null;
    street?: string | null;
    village_town?: string | null;
    taluk_name?: string | null;
    pincode?: string | null;
    district_name?: string | null;
    constituency_name?: string | null;
  };
  subject: string;
  description: string;
  category_id?: string | null;
  category_name?: string | null;
  department_id: string;
  department_name?: string | null;
  department_type?: string | null;
  district_id?: string | null;
  district_name?: string | null;
  constituency_id?: string | null;
  constituency_name?: string | null;
  received_date: string;
  received_location?: string | null;
  received_by_name?: string | null;
  petition_source: string;
  priority: Priority;
  status: PetitionStatus;
  due_date?: string | null;
  sla_days_applied?: number | null;
  is_overdue: boolean;
  rejection_reason?: string | null;
  resolution_summary?: string | null;
  requires_field_verification: boolean;
  assignments: Record<string, { id: string; full_name: string; role: string; email: string; designation?: string | null } | null>;
  assignment_history: Array<{
    id: string;
    assigned_to?: string | null;
    assigned_role_code: string;
    assigned_by?: string | null;
    due_date?: string | null;
    priority: string;
    instructions?: string | null;
    assignment_status: string;
    assigned_at: string;
  }>;
  documents: Array<{
    id: string;
    document_type: string;
    file_name: string;
    mime_type: string;
    file_size_bytes: number;
    description?: string | null;
    uploaded_by?: string | null;
    created_at: string;
    signed_url: string;
  }>;
  status_history: Array<{
    id: string;
    from_status?: string | null;
    to_status: string;
    changed_by: string;
    remarks?: string | null;
    created_at: string;
  }>;
  field_verifications: Array<{
    id: string;
    submitted_by?: string | null;
    visit_date: string;
    location_details?: string | null;
    findings: string;
    citizen_feedback?: string | null;
    recommendation: string;
    verification_status: string;
    reviewer_remarks?: string | null;
    created_at: string;
  }>;
  action_reports: Array<{
    id: string;
    submitted_by?: string | null;
    department_name?: string | null;
    action_date: string;
    action_summary: string;
    action_details: string;
    outcome: string;
    external_reference_no?: string | null;
    review_status: string;
    reviewer_remarks?: string | null;
    created_at: string;
  }>;
  remarks: Array<{
    id: string;
    author: string;
    author_role?: string | null;
    remark_type: string;
    content: string;
    created_at: string;
  }>;
  referrals: Array<{
    id: string;
    referral_type: string;
    external_authority_name?: string | null;
    external_letter_ref_no?: string | null;
    referred_date: string;
    response_status: string;
    remarks?: string | null;
  }>;
  escalations: Array<{
    id: string;
    escalation_level: number;
    reason: string;
    status: string;
    created_at: string;
  }>;
  allowed_next_statuses: string[];
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface DashboardSummary {
  role: RoleCode;
  kpis: {
    total: number;
    received: number;
    assigned_to_party_member: number;
    forwarded_to_department: number;
    in_progress: number;
    resolved: number;
    rejected: number;
    overdue: number;
    pending_with_departments: number;
    resolution_rate: number;
  };
  charts: {
    department_workflow: Array<{
      department: string;
      received: number;
      verification: number;
      in_progress: number;
      resolved: number;
      pending: number;
      overdue: number;
      total: number;
      resolution_rate: number;
    }>;
    by_category: Array<{ name: string; value: number }>;
    monthly_trends: Array<{ month: string; received: number; resolved: number }>;
    by_district: Array<{ district: string; total: number; resolved: number; pending: number }>;
    department_scorecard: Array<{
      department: string;
      total: number;
      resolved: number;
      pending: number;
      overdue: number;
      resolution_rate: number;
    }>;
  };
  overdue_escalations: Array<{
    id: string;
    reference_no: string;
    subject: string;
    department_name?: string | null;
    district_name?: string | null;
    priority: Priority;
    status: PetitionStatus;
    due_date?: string | null;
  }>;
  recent_petitions: Array<{
    id: string;
    reference_no: string;
    citizen_name: string;
    subject: string;
    department_name?: string | null;
    priority: Priority;
    status: PetitionStatus;
    received_date?: string | null;
    is_overdue: boolean;
  }>;
}
