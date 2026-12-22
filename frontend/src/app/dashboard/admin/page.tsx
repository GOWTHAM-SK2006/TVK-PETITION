"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { RoleDashboardView } from "@/components/dashboard/RoleDashboardView";

export default function AdminDashboardPage() {
  return (
    <AppShell>
      <RoleDashboardView
        title="Super Admin Dashboard"
        subtitle="System-wide petition lifecycle metrics, department scorecards, SLA escalations, and live database analytics."
        showAllAdminCharts={true}
      />
    </AppShell>
  );
}
