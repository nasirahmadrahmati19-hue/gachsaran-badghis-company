"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { TABS } from "@/lib/utils";
import { Btn, IconBtn, Modal, Input, cx } from "@/lib/ui";

export default function Frame({ children }: any) {
  const app = useApp();
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);
  const tabsKey = (app.tabs || []).join(",");

  useEffect(() => {
    if (!app.ready || !app.user) return;
    const id = setTimeout(() => {
      TABS.filter(t => tabsKey.split(",").includes(t.key)).forEach(t => router.prefetch(t.path));
      router.prefetch("/access"); router.prefetch("/login");
    }, 200);
    return () => clearTimeout(id);
  }, [app.ready, app.user, tabsKey, router]);

  useEffect(() => { setMenu(false); }, [path]);

  const copyLink = async () => { try { await navigator.clipboard.writeText(location.origin); app.toast("📋 لینک کپی شد"); } catch { app.toast("کپی ناموفق", "err"); } };

  if (!app.ready && !app.user) return (
    <div className="min-h-dvh grid place-items-center">
      <div className="text-center"><img src="/icon.svg" alt="" className="w-14 h-14 rounded-2xl mx-auto mb-4 opacity-80" /><div className="text-sm text-mute font-bold">در حال بارگذاری…</div></div>
    </div>
  );
  if (!app.user) return <>{children}</>;
  if (path === "/login") return <>{children}</>;
  if (!app.configured) return <>{children}</>;

  if (app.profile?.role === "pending") return <PendingGate app={app} />;
  if (app.profile?.role === "rejected") return <Gate icon="⛔" title="درخواست تأیید نشد" sub="با مدیر برنامه تماس بگیرید یا کد دعوت معتبر وارد کنید." app={app} />;
  if (app.profile && app.profile.active === false) return <Gate icon="🚫" title="دسترسی مسدود شده" sub="با مدیر برنامه تماس بگیرید." app={app} />;
  if (app.profile && (app.profile.role === "owner" || app.profile.role === "member") && app.tabs.length === 0)
    return <Gate icon="🗂️" title="هنوز بخشی برای شما فعال نیست" sub="از مالک بخواهید حداقل یک تب را برای شما روشن کند." app={app} />;

  if (path === "/") return <>{children}</>;

  const tab = TABS.find(t => path.startsWith(t.path));
  const isAccess = path.startsWith("/access");
  if (isAccess && !app.isOwner && !app.isSuper) return <Shell><Locked /></Shell>;
  if (tab && !app.tabs.includes(tab.key)) return <Shell><Locked /></Shell>;
  const visible = TABS.filter(t => app.tabs.includes(t.key));

  const Nav = (
    <nav className="flex flex-col gap-1">
      {visible.map(t => (
        <Link key={t.key} href={t.path} prefetch className={cx("nav-item", path.startsWith(t.path) && "active")}>
          <span className="text-lg">{t.icon}</span><span className="flex-1">{t.label}</span>
        </Link>
      ))}
      {(app.isOwner || app.isSuper) && <Link href="/access" prefetch className={cx("nav-item mt-1", isAccess && "active")}><span className="text-lg">🔐</span><span className="flex-1">دسترسی‌ها</span></Link>}
    </nav>
  );

  const Footer = (
    <div className="mt-auto pt-4 space-y-1">
      <button onClick={copyLink} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-mute hover:text-ink hover:bg-ink/5 transition-colors"><span className="text-lg">🔗</span>کپی لینک برنامه</button>
      <button onClick={() => { if (app.canInstall) app.install(); else setIosHelp(true); }} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-mute hover:text-ink hover:bg-ink/5 transition-colors"><span className="text-lg">📲</span>نصب برنامه</button>
      <div className="flex items-center gap-3 rounded-xl bg-raise p-3 mt-2">
        {app.user.photoURL ? <img src={app.user.photoURL} alt="" className="w-9 h-9 rounded-full" referrerPolicy="no-referrer" /> : <div className="w-9 h-9 rounded-full bg-brand/15 grid place-items-center text-sm">👤</div>}
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-black text-ink truncate">{app.user.displayName || "کاربر"}</div>
          <div className="text-[10px] text-mute">{app.isSuper ? "مدیر کل" : app.isOwner ? "مالک" : app.canEdit ? "همکار" : "فقط مشاهده"}</div>
        </div>
        <IconBtn title="تم" onClick={() => app.setTheme(app.theme === "dark" ? "light" : "dark")}>{app.theme === "dark" ? "☀️" : "🌙"}</IconBtn>
        <IconBtn title="خروج" onClick={app.logout}>🚪</IconBtn>
      </div>
      <div className={cx("flex items-center justify-center gap-2 py-1.5 text-[11px] font-bold", app.online ? "text-green" : "text-amber")}>
        <span className={cx("w-1.5 h-1.5 rounded-full", app.online ? "bg-green" : "bg-amber")} />{app.online ? "آنلاین" : "آفلاین"}
      </div>
    </div>
  );

  return (
    <Shell>
      <aside className="hidden lg:flex fixed inset-y-0 right-0 w-[248px] flex-col bg-surface border-l border-line p-4 z-40 no-print">
        <Brand biz={app.biz} /><div className="mt-6 flex-1 overflow-y-auto">{Nav}</div>{Footer}
      </aside>

      <header className="lg:hidden fixed top-0 inset-x-0 h-16 bg-surface/95 backdrop-blur border-b border-line z-40 flex items-center gap-2 px-4 no-print">
        <IconBtn title="منو" onClick={() => setMenu(true)}>☰</IconBtn>
        <div className="flex-1 font-black text-ink text-[15px] truncate">{tab?.icon} {tab?.label || (isAccess ? "دسترسی‌ها" : app.biz)}</div>
        <IconBtn title="تم" onClick={() => app.setTheme(app.theme === "dark" ? "light" : "dark")}>{app.theme === "dark" ? "☀️" : "🌙"}</IconBtn>
      </header>

      {menu && (
        <div className="lg:hidden fixed inset-0 z-50 no-print">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 right-0 w-[280px] bg-surface p-4 flex flex-col animate-slideIn overflow-y-auto">
            <div className="flex items-center justify-between"><Brand biz={app.biz} /><IconBtn onClick={() => setMenu(false)}>✕</IconBtn></div>
            <div className="mt-6 flex-1">{Nav}</div>{Footer}
          </div>
        </div>
      )}

      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-surface/95 backdrop-blur border-t border-line z-40 flex no-print" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {visible.slice(0, 4).map(t => (
          <Link key={t.key} href={t.path} prefetch className={cx("flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold transition-colors", path.startsWith(t.path) ? "text-brand" : "text-mute")}>
            <span className="text-xl">{t.icon}</span>{t.label}
          </Link>
        ))}
        <button onClick={() => setMenu(true)} className="flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold text-mute"><span className="text-xl">☰</span>بیشتر</button>
      </nav>

      <main className="lg:mr-[248px] pt-20 lg:pt-8 pb-28 lg:pb-10 px-4 lg:px-8 max-w-[1100px] mx-auto">{children}</main>

      <Modal open={iosHelp} onClose={() => setIosHelp(false)} title="📲 نصب برنامه">
        <div className="space-y-3 text-sm text-ink">
          <div className="rounded-xl bg-raise p-4"><b>Android / Chrome</b><br /><span className="text-mute text-[13px]">منوی ⋮ → «نصب برنامه»</span></div>
          <div className="rounded-xl bg-raise p-4"><b>iPhone / Safari</b><br /><span className="text-mute text-[13px]">اشتراک ⎋ → «Add to Home Screen»</span></div>
          <div className="rounded-xl bg-raise p-4"><b>کامپیوتر</b><br /><span className="text-mute text-[13px]">آیکون ⊕ در نوار آدرس</span></div>
        </div>
      </Modal>
    </Shell>
  );
}

const Shell = ({ children }: any) => <div className="min-h-dvh">{children}</div>;
const Brand = ({ biz }: any) => (
  <Link href="/accounts" prefetch className="flex items-center gap-3 px-1">
    <img src="/icon.svg" alt="" className="w-10 h-10 rounded-xl shrink-0" />
    <div className="min-w-0"><div className="font-black text-ink text-[14px] leading-tight truncate">{biz}</div><div className="text-[10px] text-mute">هرات • خاجه کله</div></div>
  </Link>
);
const Locked = () => (
  <div className="min-h-[60vh] grid place-items-center"><div className="text-center"><div className="text-4xl mb-4 opacity-40">🔒</div><h2 className="text-lg font-black text-ink">این بخش برای شما فعال نیست</h2><p className="text-[13px] text-mute mt-2">مالک می‌تواند آن را روشن کند.</p><Link href="/"><Btn className="mt-5">بازگشت به بخش‌های من</Btn></Link></div></div>
);
const Gate = ({ icon, title, sub, app }: any) => (
  <div className="min-h-dvh grid place-items-center p-4">
    <div className="w-full max-w-sm rounded-3xl bg-surface border border-line p-8 text-center">
      <div className="text-5xl mb-4 opacity-50">{icon}</div>
      <h2 className="text-lg font-black text-ink">{title}</h2>
      <p className="text-[13px] text-mute mt-3 leading-relaxed">{sub}</p>
      <Btn variant="soft" onClick={app.logout} className="mt-6">🚪 خروج</Btn>
    </div>
  </div>
);
function PendingGate({ app }: any) {
  const [code, setCode] = useState(app.inviteCode || "");
  return (
    <div className="min-h-dvh grid place-items-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-surface border border-line p-8">
        <div className="text-center">
          <div className="text-5xl mb-4 opacity-50">⏳</div>
          <h2 className="text-lg font-black text-ink">در انتظار تأیید مدیر</h2>
          <p className="text-[13px] text-mute mt-3 leading-relaxed">درخواست <b dir="ltr">{app.user?.email}</b> برای مدیر ارسال شد. پس از تأیید، مالک فضای خصوصی خودتان می‌شوید. این صفحه خودکار به‌روز می‌شود.</p>
        </div>
        <div className="mt-6 rounded-2xl bg-raise p-4 space-y-3">
          <div className="text-[13px] font-black text-ink">🔗 لینک دعوت دارید؟</div>
          <p className="text-[11px] text-mute leading-relaxed">اگر مالک برایتان لینک دعوت فرستاده، کد آن را اینجا وارد کنید تا فوراً به تیم او وصل شوید.</p>
          <Input label="کد دعوت" value={code} onChange={setCode} placeholder="مثلاً: k7m2p9x4" />
          <Btn className="w-full" disabled={app.redeeming} onClick={() => app.redeemInvite(code)}>{app.redeeming ? "در حال اتصال…" : "✅ اتصال به تیم"}</Btn>
        </div>
        <div className="mt-5 flex justify-center"><Btn variant="soft" onClick={app.logout}>🚪 خروج</Btn></div>
      </div>
    </div>
  );
}
