"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { RoleDashboardView } from "@/components/dashboard/RoleDashboardView";

export default function PartyMemberDashboardPage() {
  return (
    <AppShell>
      <RoleDashboardView
        title="Party Member Dashboard"
        subtitle="View your assigned field verification tasks, upload site photographs, and submit citizen feedback reports."
      />
    </AppShell>
  );
}
