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
    const r = app.profile?.role;
    if (!r || r === "pending" || r === "rejected" || app.profile?.active === false) return;
    const first = TABS.find(t => app.tabs.includes(t.key));
    if (first) router.replace(first.path);
  }, [app.ready, app.user, app.profile?.role, app.profile?.active, app.tabs.join(",")]);
  return <div className="min-h-dvh grid place-items-center"><div className="text-5xl animate-pulseDot">🌾</div></div>;
}
