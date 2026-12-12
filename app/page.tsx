"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { TABS } from "@/lib/utils";

export default function Home() {
  const app = useApp();
  const router = useRouter();
  const role = app.profile?.role || "";
  const tabsKey = (app.tabs || []).join(",");

  useEffect(() => {
    if (!app.ready) return;
    if (!app.user) { router.replace("/login"); return; }
    if (!role || role === "pending" || role === "rejected" || app.profile?.active === false) return;
    const first = TABS.find(t => tabsKey.split(",").includes(t.key));
    if (first) router.replace(first.path);
    else if (app.isOwner || app.isSuper) router.replace("/access");
  }, [app.ready, app.user, role, tabsKey, app.profile?.active, app.isOwner, app.isSuper, router]);

  return <div className="min-h-dvh grid place-items-center"><img src="/icon.svg" alt="" className="w-12 h-12 rounded-2xl opacity-70" /></div>;
}
