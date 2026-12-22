"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { RoleDashboardView } from "@/components/dashboard/RoleDashboardView";

export default function CoordinatorDashboardPage() {
  return (
    <AppShell>
      <RoleDashboardView
        title="District / Constituency Coordinator Dashboard"
        subtitle="Oversee petitions within your geographical jurisdiction, assign field verification tasks, and escalate overdue items."
        showAllAdminCharts={true}
      />
    </AppShell>
  );
}
