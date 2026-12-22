"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { RoleDashboardView } from "@/components/dashboard/RoleDashboardView";

export default function MinisterDashboardPage() {
  return (
    <AppShell>
      <RoleDashboardView
        title="Minister / Department Head Dashboard"
        subtitle="Monitor department petitions, review scanned citizen letters, approve field reports, and track resolution performance."
        showAllAdminCharts={true}
      />
    </AppShell>
  );
}
