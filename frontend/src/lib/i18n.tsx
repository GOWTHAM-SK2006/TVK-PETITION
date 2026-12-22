"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Language = "en" | "ta";

const TRANSLATIONS: Record<string, { en: string; ta: string }> = {
  appName: { en: "TVK Makkal Sevai", ta: "த.வெ.க மக்கள் சேவை" },
  appSubtitle: { en: "Enterprise Petition & Grievance Management", ta: "நிறுவன மனு மற்றும் குறைதீர்க்கும் மேலாண்மை" },
  demoBadge: { en: "DEMO MODE", ta: "மாதிரி முறை" },
  staffOnlyNotice: {
    en: "Authorized Staff Portal — Citizens submit physical letters at party offices.",
    ta: "அங்கீகரிக்கப்பட்ட பணியாளர் தளம் — குடிமக்கள் அலுவலகங்களில் நேரில் மனு சமர்ப்பிக்கின்றனர்.",
  },

  // Navigation
  navDashboard: { en: "Dashboard", ta: "டாஷ்போர்டு" },
  navPetitions: { en: "Petitions", ta: "மனுக்கள்" },
  navRegisterPetition: { en: "Register Petition", ta: "புதிய மனு பதிவு" },
  navAssignments: { en: "Assignments", ta: "பணி ஒதுக்கீடுகள்" },
  navVerification: { en: "Field Verification", ta: "கள ஆய்வு" },
  navActionTaken: { en: "Action Taken", ta: "எடுக்கப்பட்ட நடவடிக்கை" },
  navDepartments: { en: "Departments", ta: "துறைகள்" },
  navMinisters: { en: "Ministers / Heads", ta: "அமைச்சர்கள் / தலைவர்கள்" },
  navStaff: { en: "Staff & Users", ta: "பணியாளர்கள்" },
  navDistricts: { en: "Districts", ta: "மாவட்டங்கள்" },
  navConstituencies: { en: "Constituencies", ta: "தொகுதிகள்" },
  navDocuments: { en: "Documents", ta: "ஆவணங்கள்" },
  navNotifications: { en: "Notifications", ta: "அறிவிப்புகள்" },
  navReports: { en: "Reports & Analytics", ta: "அறிக்கைகள்" },
  navAuditLogs: { en: "Audit Logs", ta: "தணிக்கை பதிவுகள்" },
  navProfile: { en: "My Profile", ta: "என் சுயவிவரம்" },
  navSettings: { en: "System Settings", ta: "அமைப்புகள்" },
  navLogout: { en: "Sign Out", ta: "வெளியேறு" },

  // Roles
  role_SUPER_ADMIN: { en: "Super Admin", ta: "சூப்பர் நிர்வாகி" },
  role_MINISTER: { en: "Minister / Dept Head", ta: "அமைச்சர் / துறைத் தலைவர்" },
  role_PARTY_MEMBER: { en: "Party Member", ta: "கட்சி உறுப்பினர்" },
  role_DISTRICT_COORDINATOR: { en: "District Coordinator", ta: "மாவட்ட ஒருங்கிணைப்பாளர்" },
  role_DEPARTMENT_OFFICER: { en: "Department Officer", ta: "துறை அதிகாரி" },

  // KPIs
  kpiTotal: { en: "Total Petitions", ta: "மொத்த மனுக்கள்" },
  kpiReceived: { en: "Received", ta: "பெறப்பட்டவை" },
  kpiAssignedMember: { en: "Field Verification", ta: "கள ஆய்வில்" },
  kpiForwarded: { en: "Forwarded to Dept", ta: "துறைக்கு அனுப்பியவை" },
  kpiInProgress: { en: "In Progress", ta: "நடைபெறுபவை" },
  kpiResolved: { en: "Resolved", ta: "தீர்க்கப்பட்டவை" },
  kpiRejected: { en: "Rejected", ta: "நிராகரிக்கப்பட்டவை" },
  kpiOverdue: { en: "Overdue / SLA Breach", ta: "காலாவதியானவை" },
  kpiPendingDept: { en: "Pending with Depts", ta: "துறைகளில் நிலுவை" },
  kpiResolutionRate: { en: "Resolution Rate", ta: "தீர்வு விகிதம்" },

  // Status labels
  status_DRAFT: { en: "Draft", ta: "வரைவு" },
  status_RECEIVED: { en: "Received", ta: "பெறப்பட்டது" },
  status_UNDER_REVIEW: { en: "Under Review", ta: "பரிசீலனையில்" },
  status_ASSIGNED_TO_PARTY_MEMBER: { en: "Assigned to Member", ta: "உறுப்பினருக்கு ஒதுக்கீடு" },
  status_FIELD_VERIFICATION: { en: "Field Verification", ta: "கள ஆய்வு" },
  status_FORWARDED_TO_DEPARTMENT: { en: "Forwarded to Dept", ta: "துறைக்கு அனுப்பப்பட்டது" },
  status_IN_PROGRESS: { en: "In Progress", ta: "நடைபெற்று வருகிறது" },
  status_ACTION_TAKEN: { en: "Action Taken", ta: "நடவடிக்கை எடுக்கப்பட்டது" },
  status_RESOLUTION_REVIEW: { en: "Resolution Review", ta: "தீர்வு ஆய்வு" },
  status_RESOLVED: { en: "Resolved", ta: "தீர்க்கப்பட்டது" },
  status_REJECTED: { en: "Rejected", ta: "நிராகரிக்கப்பட்டது" },
  status_RETURNED_FOR_CORRECTION: { en: "Returned", ta: "திருத்தத்திற்கு திருப்பப்பட்டது" },
  status_ADDITIONAL_INFO_REQUIRED: { en: "More Info Needed", ta: "கூடுதல் தகவல் தேவை" },
  status_ON_HOLD: { en: "On Hold", ta: "நிறுத்தி வைக்கப்பட்டது" },
  status_REOPENED: { en: "Reopened", ta: "மீண்டும் திறக்கப்பட்டது" },

  // Priorities
  priority_NORMAL: { en: "Normal", ta: "சாதாரணம்" },
  priority_HIGH: { en: "High", ta: "அதிகம்" },
  priority_URGENT: { en: "Urgent", ta: "அவசரம்" },
  priority_CRITICAL: { en: "Critical", ta: "மிக அவசரம்" },

  // Common actions
  signIn: { en: "Sign In", ta: "உள்நுழைக" },
  forgotPassword: { en: "Forgot Password?", ta: "கடவுச்சொல் மறந்ததா?" },
  save: { en: "Save", ta: "சேமி" },
  cancel: { en: "Cancel", ta: "ரத்து" },
  submit: { en: "Submit", ta: "சமர்ப்பி" },
  saveDraft: { en: "Save as Draft", ta: "வரைவாக சேமி" },
  search: { en: "Search", ta: "தேடுக" },
  filter: { en: "Filter", ta: "வடிகட்டு" },
  exportCsv: { en: "Export CSV", ta: "CSV ஏற்றுமதி" },
  exportExcel: { en: "Export Excel", ta: "Excel ஏற்றுமதி" },
  exportPdf: { en: "Export PDF", ta: "PDF ஏற்றுமதி" },
  print: { en: "Print", ta: "அச்சிடு" },
  view: { en: "View", ta: "பார்க்க" },
  loading: { en: "Loading...", ta: "ஏற்றுகிறது..." },
  noData: { en: "No records found", ta: "பதிவுகள் எதுவும் இல்லை" },
};

interface LanguageContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  toggleLang: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("tvk_ms_lang") as Language | null;
    if (saved === "en" || saved === "ta") setLangState(saved);
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    window.localStorage.setItem("tvk_ms_lang", next);
  };

  const toggleLang = () => setLang(lang === "en" ? "ta" : "en");

  const t = (key: string) => TRANSLATIONS[key]?.[lang] || TRANSLATIONS[key]?.en || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
