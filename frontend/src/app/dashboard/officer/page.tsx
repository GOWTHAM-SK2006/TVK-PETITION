"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { RoleDashboardView } from "@/components/dashboard/RoleDashboardView";

export default function OfficerDashboardPage() {
  return (
    <AppShell>
      <RoleDashboardView
        title="Department Officer / Staff Dashboard"
        subtitle="Register physical citizen letters, review uploaded documents, record action-taken reports, and track completion deadlines."
      />
    </AppShell>
  );
}
