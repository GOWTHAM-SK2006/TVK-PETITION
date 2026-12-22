"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ROLE_DASHBOARD_PATH } from "@/lib/constants";
import { LoadingState } from "@/components/ui/Feedback";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user) {
      router.replace(ROLE_DASHBOARD_PATH[user.primary_role_code] || "/dashboard");
    } else {
      router.replace("/login");
    }
  }, [user, loading, router]);

  return (
    <div className="min-h-screen bg-tvk-bg flex items-center justify-center">
      <LoadingState message="Loading TVK Makkal Sevai..." />
    </div>
  );
}
