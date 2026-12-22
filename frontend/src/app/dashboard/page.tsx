"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ROLE_DASHBOARD_PATH } from "@/lib/constants";
import { LoadingState } from "@/components/ui/Feedback";

export default function DashboardRedirect() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else router.replace(ROLE_DASHBOARD_PATH[user.primary_role_code] || "/dashboard/admin");
  }, [user, loading, router]);

  return <LoadingState />;
}
