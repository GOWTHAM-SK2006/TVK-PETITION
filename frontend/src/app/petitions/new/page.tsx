"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PetitionForm } from "@/components/petitions/PetitionForm";

export default function RegisterPetitionPage() {
  return (
    <AppShell>
      <div className="space-y-5 max-w-5xl mx-auto">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">Register New Physical Petition</h1>
          <p className="text-xs sm:text-sm text-tvk-muted mt-0.5">
            Digitize a physical citizen letter, attach the scanned original document, and initiate the tracking lifecycle.
          </p>
        </div>
        <PetitionForm />
      </div>
    </AppShell>
  );
}
