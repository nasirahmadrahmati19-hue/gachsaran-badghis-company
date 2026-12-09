"use client";
import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/lib/store";
import { TABS, fa, sum, jStr } from "@/lib/utils";
import { Btn, IconBtn, Modal, cx, Badge } from "@/lib/ui";

export default function Frame({ children }: any) {
  const app = useApp();
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);
  const copyAppLink = async () => { try { await navigator.clipboard.writeText(location.origin); app.toast("📋 لینک برنامه کپی شد — هر کس باز کند درخواستش برای شما می‌آید", "info"); } catch { app.toast("کپی ناموفق بود", "err"); } };

  if (!app.ready) return <div className="min-h-dvh grid place-items-center"><div className="text-center animate-pop"><img src="/icon.svg" alt="" className="w-16 h-16 rounded-2xl mx-auto mb-4 animate-pulseDot" /><div className="font-black text-ink">در حال بارگذاری…</div><div className="text-xs text-mute font-bold mt-2">اتصال به حساب جیمیل شما</div></div></div>;
  if (!app.user || path === "/login" || path === "/") return <>{children}</>;
  if (!app.configured) return <>{children}</>;
  if (app.profile?.role === "pending") return <Gate icon="⏳" title="درخواست شما ارسال شد" sub={app.emailOn ? `درخواست ${app.user.email} به ایمیل مدیر فرستاده شد. پس از تأیید، مالک فضای خصوصی خودتان می‌شوید. این صفحه خودکار به‌روز می‌شود.` : `درخواست ${app.user.email} در بخش مدیریت دسترسی مدیر ثبت شد. پس از تأیید، مالک فضای خصوصی خودتان می‌شوید.`} app={app} />;
  if (app.profile?.role === "rejected") return <Gate icon="⛔" title="درخواست شما تأیید نشد" sub="برای دسترسی با مدیر برنامه تماس بگیرید." app={app} />;
  if (app.profile && app.profile.active === false) return <Gate icon="🚫" title="دسترسی شما مسدود شده" sub="با مدیر برنامه تماس بگیرید." app={app} />;

  const tab = TABS.find(t => path.startsWith(t.path));
  const isAccess = path.startsWith("/access");
  if (isAccess && !app.isOwner && !app.isSuper) return <Shell><Locked /></Shell>;
  if (tab && !app.tabs.includes(tab.key)) return <Shell><Locked /></Shell>;
  const counts: any = { customers: app.data.customers.length, warehouse: sum(app.data.warehouse, (m: any) => m.kind === "in" ? m.bori : -m.bori), journal: app.data.journal.filter((j: any) => j.dateJ === jStr()).length, invoices: app.data.invoices.length };

  const Nav = (
    <nav className="flex flex-col gap-1.5">
      {TABS.filter(t => app.tabs.includes(t.key)).map(t => (
        <Link key={t.key} href={t.path} onClick={() => setMenu(false)} className={cx("nav-item", path.startsWith(t.path) && "active")}>
          <span className="text-lg">{t.icon}</span><span className="flex-1">{t.label}</span>
          {counts[t.key] !== undefined && counts[t.key] !== 0 && <span className={cx("text-[10px] font-black px-1.5 py-0.5 rounded-md", path.startsWith(t.path) ? "bg-side/15 text-side" : "bg-gold/15 text-gold")}>{fa(counts[t.key])}</span>}
        </Link>
      ))}
      {(app.isOwner || app.isSuper) && <Link href="/access" onClick={() => setMenu(false)} className={cx("nav-item mt-2 border border-dashed border-gold/30", isAccess && "active")}><span className="text-lg">🔐</span><span className="flex-1">مدیریت دسترسی</span></Link>}
    </nav>
  );

  const Footer = (
    <div className="mt-auto pt-4 space-y-3">
      <button onClick={copyAppLink} className="w-full rounded-xl bg-gradient-to-l from-brand to-amber text-white px-3 py-2.5 text-xs font-black shadow-glow hover:brightness-110 active:scale-[.98] transition-all">🔗 کپی لینک برنامه / دعوت</button>
      <div className={cx("flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-black border", app.online ? "border-green/30 text-green bg-green/10" : "border-amber/40 text-amber bg-amber/10")}>
        <span className={cx("w-2 h-2 rounded-full", app.online ? "bg-green" : "bg-amber animate-pulseDot")} />{app.online ? "آنلاین — ذخیره در جیمیل شما ☁️" : "آفلاین — سینک خودکار پس از اتصال"}
      </div>
      {!app.isOwner && app.profile?.workspace && <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-[10px] font-bold text-wheat/60 break-all" dir="ltr">فضای کاری: {app.profile.workspace}</div>}
      <div className="flex gap-2">
        <button onClick={() => { if (app.canInstall) app.install(); else setIosHelp(true); }} className="flex-1 rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs font-black text-wheat hover:border-gold/50 transition-colors">📲 نصب برنامه</button>
        <IconBtn title="تغییر تم" onClick={() => app.setTheme(app.theme === "dark" ? "light" : "dark")} className="!text-wheat hover:!bg-white/10">{app.theme === "dark" ? "☀️" : "🌙"}</IconBtn>
      </div>
      <div className="flex items-center gap-2.5 rounded-xl bg-white/5 border border-white/10 p-2.5">
        {app.user.photoURL ? <img src={app.user.photoURL} alt="" className="w-9 h-9 rounded-full border border-gold/40" referrerPolicy="no-referrer" /> : <div className="w-9 h-9 rounded-full bg-gold/20 grid place-items-center">👤</div>}
        <div className="flex-1 min-w-0"><div className="text-xs font-black text-wheat truncate">{app.user.displayName || "کاربر"}</div><div className="text-[10px] text-wheat/50 truncate" dir="ltr">{app.user.email}</div></div>
        <IconBtn title="خروج" onClick={app.logout} className="!text-wheat/60 hover:!text-red hover:!bg-red/10">🚪</IconBtn>
      </div>
      <div className="flex justify-center gap-1.5">{app.isSuper ? <Badge tone="gold">👑 مدیر کل</Badge> : app.isOwner ? <Badge tone="gold">👑 مالک</Badge> : app.canEdit ? <Badge tone="green">✏️ همکار</Badge> : <Badge tone="blue">👁 فقط مشاهده</Badge>}</div>
    </div>
  );

  return (
    <Shell>
      <aside className="hidden lg:flex fixed inset-y-0 right-0 w-[264px] flex-col bg-side border-l border-white/10 p-5 z-40 no-print">
        <Brand biz={app.biz} /><div className="mt-6 flex-1 overflow-y-auto pl-1">{Nav}</div>{Footer}
      </aside>
      <header className="lg:hidden fixed top-0 inset-x-0 h-14 bg-side/95 backdrop-blur border-b border-white/10 z-40 flex items-center gap-2 px-4 no-print">
        <IconBtn title="منو" onClick={() => setMenu(true)} className="!text-wheat">☰</IconBtn>
        <div className="flex-1 font-black text-wheat text-sm truncate">{tab?.icon} {tab?.label || (isAccess ? "🔐 مدیریت دسترسی" : app.biz)}</div>
        {(app.isOwner || app.isSuper) && <Link href="/access" title="لینک دعوت" className="w-9 h-9 grid place-items-center text-wheat">🔗</Link>}
        <span className={cx("w-2.5 h-2.5 rounded-full", app.online ? "bg-green" : "bg-amber animate-pulseDot")} />
        <IconBtn title="تم" onClick={() => app.setTheme(app.theme === "dark" ? "light" : "dark")} className="!text-wheat">{app.theme === "dark" ? "☀️" : "🌙"}</IconBtn>
      </header>
      {menu && (
        <div className="lg:hidden fixed inset-0 z-50 no-print">
          <div className="absolute inset-0 bg-side/70 backdrop-blur-sm animate-pop" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 right-0 w-[290px] bg-side border-l border-white/10 p-5 flex flex-col animate-pop overflow-y-auto">
            <div className="flex items-center justify-between"><Brand biz={app.biz} /><IconBtn onClick={() => setMenu(false)} className="!text-wheat">✕</IconBtn></div>
            <div className="mt-6 flex-1">{Nav}</div>{Footer}
          </div>
        </div>
      )}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-side/95 backdrop-blur border-t border-white/10 z-40 grid grid-cols-5 no-print" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {TABS.filter(t => app.tabs.includes(t.key)).slice(0, 4).map(t => (
          <Link key={t.key} href={t.path} className={cx("flex flex-col items-center gap-0.5 py-2 text-[10px] font-black transition-colors", path.startsWith(t.path) ? "text-gold" : "text-wheat/50")}><span className="text-lg">{t.icon}</span>{t.label}</Link>
        ))}
        <button onClick={() => setMenu(true)} className="flex flex-col items-center gap-0.5 py-2 text-[10px] font-black text-wheat/50"><span className="text-lg">☰</span>بیشتر</button>
      </nav>
      <main className="lg:mr-[264px] pt-20 lg:pt-8 pb-24 lg:pb-10 px-4 lg:px-8 max-w-[1200px]">{children}</main>
      <Modal open={iosHelp} onClose={() => setIosHelp(false)} title="📲 نصب روی موبایل">
        <ol className="space-y-3 text-sm font-bold text-ink list-decimal pr-5">
          <li>در <b>Android/Chrome</b>: منوی ⋮ مرورگر → «نصب برنامه» یا «افزودن به صفحه اصلی».</li>
          <li>در <b>iPhone/Safari</b>: دکمه اشتراک ⎋ → «Add to Home Screen» ➕.</li>
          <li>در <b>کامپیوتر</b>: آیکون نصب ⊕ در نوار آدرس Chrome/Edge.</li>
        </ol>
        <p className="mt-4 text-xs text-mute font-bold">پس از نصب، برنامه بدون اینترنت هم باز می‌شود و داده‌ها بعد از اتصال سینک می‌گردد. ✅</p>
      </Modal>
    </Shell>
  );
}
const Shell = ({ children }: any) => <div className="min-h-dvh">{children}</div>;
const Brand = ({ biz }: any) => (
  <Link href="/accounts" className="flex items-center gap-3">
    <div className="w-11 h-11 rounded-2xl overflow-hidden shadow-glow shrink-0"><img src="/icon.svg" alt="لوگو" className="w-full h-full" /></div>
    <div><div className="font-black text-wheat text-sm leading-tight">{biz}</div><div className="text-[10px] text-gold/70 font-bold">هرات • خاجه کله</div></div>
  </Link>
);
const Locked = () => (
  <div className="min-h-[60vh] grid place-items-center"><div className="text-center animate-pop"><div className="text-6xl mb-4">🔒</div><h2 className="text-xl font-black text-ink">دسترسی به این بخش را ندارید</h2><p className="text-sm text-mute font-bold mt-2">مالک این فضای کاری می‌تواند تب‌های بیشتری برای شما فعال کند.</p><Link href="/"><Btn className="mt-5">بازگشت به بخش‌های من</Btn></Link></div></div>
);
const Gate = ({ icon, title, sub, app }: any) => (
  <div className="min-h-dvh grid place-items-center p-4"><div className="w-full max-w-md rounded-2xl bg-surface border border-line shadow-card p-8 text-center animate-pop"><div className="text-6xl mb-4">{icon}</div><h2 className="text-xl font-black text-ink">{title}</h2><p className="text-sm text-mute font-bold mt-3 leading-7">{sub}</p><div className="mt-6 flex justify-center gap-2"><Btn variant="soft" onClick={app.logout}>🚪 خروج</Btn></div></div></div>
);
