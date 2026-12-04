"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { TABS } from "@/lib/utils";

export default function Home() {
  const app = useApp();
  const router = useRouter();
  useEffect(() => {
    if (!app.ready) return;
    if (!app.user) { router.replace("/login"); return; }
    if (app.profile?.role === "pending" || app.profile?.active === false) return; // frame پیام را نشان می‌دهد
    const first = TABS.find(t => app.tabs.includes(t.key));
    router.replace(first ? first.path : "/login");
  }, [app.ready, app.user, app.tabs.join(","), app.profile?.role]);
  return (
    <div className="min-h-dvh grid place-items-center">
      <div className="text-5xl animate-pulseDot">🌾</div>
    </div>
  );
}
