"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { formatDateTime } from "@/lib/utils";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState, LoadingState } from "@/components/ui/Feedback";
import { Card } from "@/components/ui/Primitives";

interface NotifItem {
  id: string;
  petition_id?: string | null;
  title_en: string;
  title_ta: string;
  message_en: string;
  message_ta: string;
  is_read: boolean;
  created_at: string;
}

export default function NotificationsPage() {
  const { t, lang } = useLanguage();
  const [items, setItems] = useState<NotifItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.get("/notifications");
      setItems(r.data.items || []);
      setUnread(r.data.unread_count || 0);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const markRead = async (id: string) => {
    await api.post(`/notifications/${id}/read`);
    load();
  };

  const markAllRead = async () => {
    await api.post("/notifications/read-all");
    load();
  };

  return (
    <AppShell>
      <div className="space-y-5 max-w-4xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-tvk-text">{t("navNotifications")}</h1>
            <p className="text-xs text-tvk-muted">{unread} unread notification(s)</p>
          </div>
          {unread > 0 && (
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCheck className="h-4 w-4" /> Mark All Read
            </Button>
          )}
        </div>

        <Card className="divide-y divide-tvk-border overflow-hidden">
          {loading ? <LoadingState /> : items.length === 0 ? <EmptyState title="No notifications yet" /> : (
            items.map((n) => (
              <div key={n.id} className={`p-4 flex items-start justify-between gap-4 transition ${n.is_read ? "bg-white" : "bg-amber-50/40"}`}>
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${n.is_read ? "bg-tvk-bg text-tvk-muted" : "bg-tvk-red text-tvk-gold"}`}>
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-tvk-text">{lang === "ta" ? n.title_ta : n.title_en}</p>
                    <p className="text-tvk-muted">{lang === "ta" ? n.message_ta : n.message_en}</p>
                    <p className="text-[10px] text-tvk-muted">{formatDateTime(n.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {n.petition_id && (
                    <Link href={`/petitions/${n.petition_id}`}><Button variant="outline" size="sm">View</Button></Link>
                  )}
                  {!n.is_read && (
                    <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>Mark Read</Button>
                  )}
                </div>
              </div>
            ))
          )}
        </Card>
      </div>
    </AppShell>
  );
}
