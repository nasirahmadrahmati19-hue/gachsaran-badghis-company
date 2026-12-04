"use client";
import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { Btn, Badge } from "@/lib/ui";
import { fa } from "@/lib/utils";

export default function Login() {
  const app = useApp();
  const router = useRouter();
  useEffect(() => { if (app.ready && app.user) router.replace("/"); }, [app.ready, app.user]);

  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      {/* روایت برند */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 bg-side overflow-hidden">
        <div className="absolute -left-24 -top-24 w-96 h-96 rounded-full bg-gold/20 blur-3xl animate-drift" />
        <div className="absolute -right-16 bottom-0 w-80 h-80 rounded-full bg-teal/15 blur-3xl animate-drift" style={{ animationDelay: "-8s" }} />
        <div className="relative flex items-center gap-3 animate-fadeUp">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gold to-brand grid place-items-center text-3xl shadow-glow">🌾</div>
          <div><div className="text-xl font-black text-wheat">گدام بوجی نورزاد</div><div className="text-xs text-gold/70 font-bold">هرات • دفتر ابری حسابات</div></div>
        </div>
        <div className="relative space-y-6">
          <h1 className="text-4xl font-black text-wheat leading-snug animate-fadeUp" style={{ animationDelay: "120ms" }}>
            هر بوجی، هر افغانی —<br /><span className="text-transparent bg-clip-text bg-gradient-to-l from-gold to-wheat">حساب‌شده و امن در جیمیل شما.</span>
          </h1>
          <div className="flex flex-wrap gap-3 animate-fadeUp" style={{ animationDelay: "240ms" }}>
            {[["🌾", "۱٬۴۵۰ بوجی در گدام"], ["📈", "۷ بخش کاری"], ["☁️", "ذخیره ابری"], ["📲", "نصب روی موبایل"], ["🔐", "دسترسی کنترل‌شده"]].map(([i, t]) => (
              <span key={t} className="rounded-full bg-white/5 border border-gold/25 px-4 py-2 text-sm font-bold text-wheat/90">{i} {t}</span>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-wheat/40 font-bold animate-fadeUp" style={{ animationDelay: "360ms" }}>آفلاین کار می‌کند • با اتصال اینترنت خودکار سینک می‌شود ✅</p>
      </div>

      {/* ورود */}
      <div className="grid place-items-center p-6">
        <div className="w-full max-w-sm animate-pop">
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold to-brand grid place-items-center text-2xl shadow-glow">🌾</div>
            <div className="font-black text-ink">گدام بوجی نورزاد</div>
          </div>
          <div className="rounded-2xl bg-surface border border-line shadow-card p-8">
            <h2 className="text-2xl font-black text-ink">ورود با جیمیل</h2>
            <p className="text-sm text-mute font-bold mt-2 leading-7">حساب شما همان جیمیل شماست؛ همه داده‌ها در فضای ابری متصل به آن ذخیره می‌شود، نه در کش مرورگر.</p>
            {app.invite && <div className="mt-4"><Badge tone="green">🔗 لینک دعوت شناسایی شد — پس از ورود، دسترسی شما فعال می‌شود</Badge></div>}
            {!app.online && <div className="mt-4"><Badge tone="gold">🟠 برای ورود اولیه به اینترنت نیاز است</Badge></div>}
            {!app.configured && (
              <div className="mt-4 rounded-xl border border-amber/40 bg-amber/10 p-3 text-xs font-bold text-ink leading-6">
                ⚙️ هنوز کانفیگ Firebase وارد نشده. مراحل ساده در فایل <b dir="ltr">README.md</b> — سپس مقادیر را در <b dir="ltr">lib/firebase.ts</b> جایگزین کنید.
              </div>
            )}
            <button onClick={app.signIn}
              className="mt-6 w-full flex items-center justify-center gap-3 rounded-xl bg-raise border-2 border-line px-4 py-3.5 font-black text-ink hover:border-brand/50 hover:shadow-glow active:scale-[.98] transition-all">
              <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
              ادامه با Google
            </button>
            <p className="mt-5 text-[11px] text-mute font-bold text-center leading-6">👑 مالک: nasirahmadrahmati19@gmail.com<br />سایر کاربران با لینک دعوت مالک یا تأیید او وارد می‌شوند.</p>
          </div>
          <p className="mt-5 text-center text-xs text-mute font-bold">📲 پس از ورود، برنامه را روی موبایل نصب کنید — آفلاین هم کار می‌کند.</p>
        </div>
      </div>
    </div>
  );
}
