"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { Badge, Btn, Input } from "@/lib/ui";

const SECTIONS = [
  { icon: "📊", name: "حسابات", desc: "موجودی، پول نقد، طلب و قرض" },
  { icon: "👥", name: "مشتریان", desc: "ثبت مشتری و حساب او" },
  { icon: "📦", name: "گدام", desc: "رسید و حوالهٔ بوجی گچ" },
  { icon: "📒", name: "روزنامچه", desc: "ثبت خودکار هر تراکنش" },
  { icon: "🧾", name: "فاکتور", desc: "فروش با چاپ و واتساپ" },
  { icon: "🤝", name: "سهام‌داران", desc: "سرمایه و برداشت هر شریک" },
  { icon: "💸", name: "مصارف", desc: "کرایه، معاش، ترانسپورت" }
];

export default function Login() {
  const app = useApp();
  const router = useRouter();
  const [about, setAbout] = useState(false);
  const [code, setCode] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(location.search).get("invite");
    if (q) { localStorage.setItem("invite", q); setCode(q); app.captureInvite?.(); }
    else setCode(localStorage.getItem("invite") || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (app.ready && app.user) router.replace("/"); }, [app.ready, app.user, router]);

  const useCode = () => {
    const c = code.trim();
    if (!c) return app.toast("کد دعوت را وارد کنید", "err");
    localStorage.setItem("invite", c);
    app.captureInvite?.();
    app.toast("🔗 کد ذخیره شد — حالا با جیمیل وارد شوید", "info");
  };

  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      <div className="relative hidden lg:flex flex-col p-10 xl:p-12 bg-side overflow-y-auto">
        <header className="flex items-center gap-3">
          <img src="/icon.svg" alt="" className="w-14 h-14 rounded-2xl" />
          <div><div className="text-xl font-black text-wheat">شرکت گچساران بادغیس</div><div className="text-xs text-wheat/60 font-bold">هرات • خاجه کله</div></div>
        </header>
        <div className="mt-8 flex-1 space-y-5">
          <h1 className="text-3xl font-black text-wheat leading-snug">دفتر دیجیتال گدام گچ و حسابات شرکت</h1>
          <p className="text-sm text-wheat/70 leading-8">هر جیمیلی که مدیر تأیید کند مالک فضای خصوصی خودش می‌شود؛ و با لینک دعوت می‌توانید همکارانتان را با دسترسی محدود به همان تب‌ها وصل کنید.</p>
          <div className="grid xl:grid-cols-2 gap-2.5">
            {SECTIONS.map(s => (
              <div key={s.name} className="flex items-start gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
                <span className="text-lg">{s.icon}</span>
                <div><div className="text-sm font-black text-wheat">{s.name}</div><div className="text-[11px] text-wheat/60 leading-5">{s.desc}</div></div>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-6 text-xs text-wheat/40 font-bold">آفلاین هم کار می‌کند • با اتصال سینک می‌شود ✅</p>
      </div>

      <div className="grid place-items-center p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-3 mb-6 justify-center">
            <img src="/icon.svg" alt="" className="w-12 h-12 rounded-2xl" />
            <div><div className="font-black text-ink">شرکت گچساران بادغیس</div><div className="text-[11px] text-mute">هرات • خاجه کله</div></div>
          </div>

          <div className="rounded-3xl bg-surface border border-line p-7">
            <h2 className="text-2xl font-black text-ink">ورود با جیمیل</h2>
            <p className="text-[13px] text-mute mt-2 leading-7">همهٔ داده‌ها در فضای ابری متصل به جیمیل شما ذخیره می‌شود، نه در کش مرورگر.</p>

            {code && <div className="mt-4"><Badge tone="green">🔗 لینک دعوت شناسایی شد — پس از ورود به تیم دعوت‌کننده می‌پیوندید</Badge></div>}
            {!app.online && <div className="mt-4"><Badge tone="gold">🟠 برای ورود اولیه اینترنت لازم است</Badge></div>}

            <button onClick={app.signIn} className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl bg-raise border border-line px-4 py-3.5 font-black text-ink hover:border-brand transition-all active:scale-[.98]">
              <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
              ادامه با Google
            </button>

            <div className="mt-5 rounded-2xl bg-raise p-4 space-y-3">
              <div className="text-[13px] font-black text-ink">🔗 کد دعوت دارید؟</div>
              <Input label="کد دعوت" value={code} onChange={setCode} placeholder="مثلاً: k7m2p9x4" />
              <Btn variant="soft" className="w-full" onClick={useCode}>ذخیره کد و ادامه</Btn>
            </div>

            <p className="mt-5 text-[11px] text-mute text-center leading-6">👑 مدیر کل: nasirahmadrahmati19@gmail.com<br />سایر کاربران پس از تأیید مدیر مالک فضای خود می‌شوند یا با لینک دعوت به تیم یک مالک می‌پیوندند.</p>
          </div>

          <div className="lg:hidden mt-4">
            <button onClick={() => setAbout(!about)} className="w-full flex items-center justify-between rounded-xl bg-surface border border-line px-4 py-3 text-sm font-black text-ink"><span>ℹ️ درباره برنامه</span><span className="text-mute text-xs">{about ? "▲" : "▼"}</span></button>
            {about && (
              <div className="mt-3 rounded-2xl bg-surface border border-line p-5 space-y-2">
                {SECTIONS.map(s => <div key={s.name} className="flex items-start gap-2 text-xs"><span>{s.icon}</span><span className="font-black text-ink">{s.name}:</span><span className="text-mute">{s.desc}</span></div>)}
              </div>
            )}
          </div>

          <p className="mt-5 text-center text-xs text-mute">📲 پس از ورود، برنامه را روی موبایل نصب کنید.</p>
        </div>
      </div>
    </div>
  );
}
