"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { Badge } from "@/lib/ui";

const SECTIONS = [
  { icon: "📊", name: "حسابات", desc: "داشبورد زنده: بوجی موجود، پول نقد، طلب و قرض" },
  { icon: "👥", name: "مشتریان", desc: "ثبت مشتری، پول، قرض و درخواست قرض" },
  { icon: "🌾", name: "گدام", desc: "رسید و حوالهٔ بوجی با موجودی خودکار" },
  { icon: "📒", name: "روزنامچه", desc: "ثبت خودکار هر ورود و خروج مالی" },
  { icon: "🧾", name: "فاکتور", desc: "فاکتور فروش با اشتراک واتساپ و چاپ / PDF" },
  { icon: "🤝", name: "سهام‌داران", desc: "سرمایهٔ هر شریک و درصد سهم او" },
  { icon: "💸", name: "مصارف", desc: "کرایه، معاش، ترانسپورت و متفرقه" }
];
const CAPS = [
  { icon: "☁️", t: "ذخیرهٔ ابری متصل به جیمیل" },
  { icon: "📲", t: "نصب روی موبایل + کار آفلاین" },
  { icon: "🔐", t: "لینک دعوت با دسترسی محدود" },
  { icon: "🌙", t: "تم تاریک/روشن + اعداد فارسی" }
];
const ABOUT = "این برنامه تمام کارهای روزمرهٔ شرکت را یک‌جا مدیریت می‌کند: موجودی بوجی در گدام، پول نقد، طلب و قرض، ثبت مشتریان، صدور فاکتور فروش، سرمایهٔ سهام‌داران و مصارف روزانه. هر چیزی که وارد یا خارج می‌شود خودکار در روزنامچه ثبت می‌گردد. هر جیمیلی که مدیر کل تأیید کند، مالک فضای خصوصی خودش می‌شود با داده‌های جدا و هر ۷ تب؛ و می‌تواند برای تیم خودش لینک دعوت با تب‌های محدود بسازد. داده‌ها به‌جای کش مرورگر در فضای ابری متصل به جیمیل شما نگهداری می‌شود.";

export default function Login() {
  const app = useApp();
  const router = useRouter();
  const [about, setAbout] = useState(false);
  useEffect(() => { if (app.ready && app.user) router.replace("/"); }, [app.ready, app.user]);

  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      {/* پنل معرفی — دسکتاپ */}
      <div className="relative hidden lg:flex flex-col p-10 xl:p-12 bg-side overflow-hidden overflow-y-auto">
        <div className="absolute -left-24 -top-24 w-96 h-96 rounded-full bg-gold/20 blur-3xl animate-drift" />
        <div className="absolute -right-16 bottom-0 w-80 h-80 rounded-full bg-teal/20 blur-3xl animate-drift" style={{ animationDelay: "-8s" }} />

        <header className="relative flex items-center gap-3 animate-fadeUp">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gold to-brand grid place-items-center text-3xl shadow-glow">🌾</div>
          <div>
            <div className="text-xl font-black text-wheat">شرکت گچساران بادغیس</div>
            <div className="text-xs text-gold/70 font-bold">هرات • خاجه کله</div>
          </div>
        </header>

        <div className="relative mt-8 flex-1 space-y-5">
          <h1 className="text-3xl font-black text-wheat leading-snug animate-fadeUp" style={{ animationDelay: "100ms" }}>
            دفتر دیجیتال گدام بوجی و حسابات شرکت
          </h1>
          <p className="text-sm text-wheat/70 font-bold leading-8 animate-fadeUp" style={{ animationDelay: "180ms" }}>{ABOUT}</p>

          <div className="grid xl:grid-cols-2 gap-2.5 animate-fadeUp" style={{ animationDelay: "260ms" }}>
            {SECTIONS.map(s => (
              <div key={s.name} className="flex items-start gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 hover:border-gold/40 transition-colors">
                <span className="text-lg">{s.icon}</span>
                <div>
                  <div className="text-sm font-black text-wheat">{s.name}</div>
                  <div className="text-[11px] text-wheat/60 font-bold leading-5">{s.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 animate-fadeUp" style={{ animationDelay: "340ms" }}>
            {CAPS.map(c => (
              <span key={c.t} className="rounded-full bg-white/5 border border-gold/25 px-3.5 py-1.5 text-xs font-bold text-wheat/90">{c.icon} {c.t}</span>
            ))}
          </div>
        </div>

        <p className="relative mt-6 text-xs text-wheat/40 font-bold animate-fadeUp" style={{ animationDelay: "420ms" }}>آفلاین کار می‌کند • با اتصال اینترنت خودکار سینک می‌شود ✅</p>
      </div>

      {/* ورود */}
      <div className="grid place-items-center p-6">
        <div className="w-full max-w-sm animate-pop">
          <div className="lg:hidden flex items-center gap-3 mb-6 justify-center">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold to-brand grid place-items-center text-2xl shadow-glow">🌾</div>
            <div>
              <div className="font-black text-ink">شرکت گچساران بادغیس</div>
              <div className="text-[11px] text-mute font-bold">هرات • خاجه کله</div>
            </div>
          </div>

          <div className="rounded-2xl bg-surface border border-line shadow-card p-8">
            <h2 className="text-2xl font-black text-ink">ورود با جیمیل</h2>
            <p className="text-sm text-mute font-bold mt-2 leading-7">حساب شما همان جیمیل شماست؛ همه داده‌ها در فضای ابری متصل به آن ذخیره می‌شود، نه در کش مرورگر. اگر تأیید نشده باشید، درخواست شما به مدیر ارسال می‌شود.</p>
            {app.invite && <div className="mt-4"><Badge tone="green">🔗 لینک دعوت شناسایی شد — پس از ورود، به تیم دعوت‌کننده می‌پیوندید</Badge></div>}
            {!app.online && <div className="mt-4"><Badge tone="gold">🟠 برای ورود اولیه به اینترنت نیاز است</Badge></div>}
            {!app.configured && (
              <div className="mt-4 rounded-xl border border-amber/40 bg-amber/10 p-3 text-xs font-bold text-ink leading-6">
                ⚙️ هنوز کانفیگ Firebase وارد نشده. مقادیر را در فایل <b dir="ltr">lib/firebase.ts</b> جایگزین کنید.
              </div>
            )}
            <button onClick={app.signIn}
              className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl bg-raise border-2 border-line px-4 py-3.5 font-black text-ink hover:border-brand/50 hover:shadow-glow active:scale-[.98] transition-all">
              <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
              ادامه با Google
            </button>
            <p className="mt-5 text-[11px] text-mute font-bold text-center leading-6">👑 مدیر کل: nasirahmadrahmati19@gmail.com<br />سایر کاربران پس از تأیید مدیر، مالک فضای خصوصی خود می‌شوند یا با لینک دعوت به تیم یک مالک می‌پیوندند.</p>
          </div>

          {/* درباره برنامه — موبایل */}
          <div className="lg:hidden mt-5">
            <button onClick={() => setAbout(!about)} className="w-full flex items-center justify-between rounded-xl bg-surface border border-line px-4 py-3 text-sm font-black text-ink">
              <span>ℹ️ درباره برنامه</span><span className="text-mute text-xs">{about ? "▲" : "▼"}</span>
            </button>
            {about && (
              <div className="mt-3 rounded-2xl bg-surface border border-line p-5 space-y-3 animate-pop">
                <p className="text-xs text-mute font-bold leading-7">{ABOUT}</p>
                <ul className="space-y-2">
                  {SECTIONS.map(s => (
                    <li key={s.name} className="flex items-start gap-2 text-xs">
                      <span>{s.icon}</span>
                      <span className="font-black text-ink">{s.name}:</span>
                      <span className="text-mute font-bold">{s.desc}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {CAPS.map(c => <span key={c.t} className="rounded-full bg-brand/10 border border-brand/25 px-2.5 py-1 text-[10px] font-bold text-brand">{c.icon} {c.t}</span>)}
                </div>
              </div>
            )}
          </div>

          <p className="mt-5 text-center text-xs text-mute font-bold">📲 پس از ورود، برنامه را روی موبایل نصب کنید — آفلاین هم کار می‌کند.</p>
        </div>
      </div>
    </div>
  );
}
