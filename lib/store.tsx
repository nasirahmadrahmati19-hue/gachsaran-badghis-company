"use client";
import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, collection, onSnapshot, query, orderBy, getDoc, getDocs, setDoc, updateDoc, writeBatch, arrayUnion } from "firebase/firestore";
import { auth, db, SUPER, WEB3FORMS_KEY, emailOn, configured, googleSignIn, getRedirectResult, signOut } from "./firebase";
import { TABS, TabKey, tabForColl, nid, fa } from "./utils";

const COLLS = ["customers", "warehouse", "journal", "invoices", "shareholders", "expenses", "loans"] as const;
export type Coll = (typeof COLLS)[number];
export type Op = { t: "set" | "up" | "del"; c: Coll; id: string; d?: any };
const ALL_TABS = TABS.map(t => t.key) as string[];
type Toast = { id: string; msg: string; tone: "ok" | "err" | "info"; action?: { label: string; fn: () => void } };
type Data = Record<Coll, any[]>;
const emptyData = (): Data => ({ customers: [], warehouse: [], journal: [], invoices: [], shareholders: [], expenses: [], loans: [] });
const Ctx = createContext<any>(null);
export const useApp = () => useContext(Ctx);

async function notifyAdmin(name: string, email: string) {
  if (!emailOn) return false;
  try {
    const r = await fetch("https://api.web3forms.com/submit", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject: "🔔 درخواست دسترسی جدید — شرکت گچساران بادغیس", from_name: "برنامه گچساران بادغیس", replyto: email, message: `درخواست جدید:\nنام: ${name}\nجیمیل: ${email}\nزمان: ${new Date().toLocaleString("fa-IR")}\n\nبرای تأیید: 🔐 مدیریت دسترسی → درخواست‌های ورود → ✅ تأیید` })
    });
    return r.ok;
  } catch { return false; }
}

export function AppProvider({ children }: any) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [data, setData] = useState<Data>(emptyData());
  const [settings, setSettings] = useState<any>({});
  const [online, setOnline] = useState(true);
  const [theme, setThemeState] = useState<"dark" | "light">("dark");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [invite, setInvite] = useState("");
  const [installEvt, setInstallEvt] = useState<any>(null);
  const dataRef = useRef(data); dataRef.current = data;

  const toast = useCallback((msg: string, tone: Toast["tone"] = "ok", action?: Toast["action"]) => {
    const id = nid();
    setToasts(t => [...t.slice(-3), { id, msg, tone, action }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), action ? 8000 : 4200);
  }, []);

  useEffect(() => {
    const saved = (localStorage.getItem("theme") as any) || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    setThemeState(saved);
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", theme === "dark"); localStorage.setItem("theme", theme); }, [theme]);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => { setOnline(true); toast("🟢 اتصال برقرار شد — داده‌ها سینک می‌شوند", "info"); };
    const off = () => { setOnline(false); toast("🟠 آفلاین شدید — تغییرات ذخیره و بعداً سینک می‌شود", "info"); };
    window.addEventListener("online", on); window.addEventListener("offline", off);
    const bip = (e: any) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener("beforeinstallprompt", bip);
    const inv = new URLSearchParams(location.search).get("invite");
    if (inv) { localStorage.setItem("invite", inv); setInvite(inv); } else setInvite(localStorage.getItem("invite") || "");
    if ("serviceWorker" in navigator && location.hostname !== "localhost") navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); window.removeEventListener("beforeinstallprompt", bip); };
  }, [toast]);

  useEffect(() => {
    if (!configured) { setAuthReady(true); return; }
    getRedirectResult(auth).catch(() => {});
    return onAuthStateChanged(auth, u => { setUser(u); setAuthReady(true); if (!u) { setProfile(null); setProfileReady(true); } });
  }, []);

  const email = (user?.email || "").toLowerCase();
  const isSuper = !!email && email === SUPER;
  const isOwner = profile?.role === "owner";
  const ws: string = profile?.workspace || email;
  const tabs: TabKey[] = isOwner ? (ALL_TABS as TabKey[]) : (profile?.tabs || []);
  const canEdit = isOwner || (profile?.active !== false && !!profile?.canEdit);

  useEffect(() => {
    if (!user) return;
    setProfileReady(false);
    let unsub: any = () => {}; let cancelled = false;
    (async () => {
      const ref = doc(db, "users", user.uid);
      const em = (user.email || "").toLowerCase();
      const base = { email: em, name: user.displayName || em.split("@")[0], photo: user.photoURL || "", lastSeen: Date.now() };
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        const code = localStorage.getItem("invite") || ""; let created = false;
        if (code) {
          try {
            const g = await getDoc(doc(db, "grants", code)); const gd: any = g.exists() ? g.data() : null;
            const ok = gd && gd.active && (gd.expiresAt === 0 || gd.expiresAt > Date.now()) && (gd.maxUses === 0 || (gd.uses || 0) < gd.maxUses);
            if (ok) {
              await setDoc(ref, { ...base, role: "member", workspace: gd.workspace, tabs: gd.tabs, canEdit: !!gd.canEdit, grantCode: code, active: true, createdAt: Date.now() });
              await updateDoc(doc(db, "grants", code), { uses: (gd.uses || 0) + 1, usedBy: arrayUnion(em) }).catch(() => {});
              localStorage.removeItem("invite"); setInvite(""); created = true;
              toast("✅ خوش آمدید! به فضای کاری دعوت‌کننده متصل شدید");
            } else toast("⚠️ لینک دعوت نامعتبر یا منقضی است", "err");
          } catch {}
        }
        if (!created) {
          if (em === SUPER) await setDoc(ref, { ...base, role: "owner", workspace: em, tabs: ALL_TABS, canEdit: true, active: true, createdAt: Date.now() });
          else {
            await setDoc(ref, { ...base, role: "pending", workspace: em, tabs: [], canEdit: false, active: true, createdAt: Date.now() });
            const sent = await notifyAdmin(base.name, em);
            toast(sent ? "📨 درخواست شما به ایمیل مدیر ارسال شد" : "📨 درخواست شما ثبت شد — در انتظار تأیید مدیر", "info");
          }
        }
      } else await updateDoc(ref, { name: base.name, photo: base.photo, lastSeen: Date.now() }).catch(() => {});
      if (cancelled) return;
      unsub = onSnapshot(ref, s => { setProfile(s.exists() ? s.data() : null); setProfileReady(true); }, () => setProfileReady(true));
    })().catch(() => { setProfileReady(true); toast("خطا در خواندن پروفایل — Rules را بررسی کنید", "err"); });
    return () => { cancelled = true; unsub(); };
  }, [user, toast]);

  useEffect(() => {
    const usable = profile && (profile.role === "owner" || profile.role === "member") && profile.active !== false;
    if (!user || !profileReady || !usable || !ws) { setData(emptyData()); setSettings({}); return; }
    const un: any[] = [];
    COLLS.filter(c => tabs.includes(tabForColl(c) as TabKey)).forEach(c => {
      un.push(onSnapshot(query(collection(db, "workspaces", ws, c), orderBy("ts", "desc")), s => setData(d => ({ ...d, [c]: s.docs.map(x => ({ id: x.id, ...x.data() })) })), () => {}));
    });
    un.push(onSnapshot(doc(db, "workspaces", ws, "meta", "settings"), s => setSettings(s.exists() ? s.data() : {}), () => {}));
    return () => un.forEach(u => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profileReady, profile?.role, profile?.active, ws, tabs.join(",")]);

  const commit = useCallback(async (ops: Op[], msg = "✅ ثبت شد", opts: { undo?: boolean; silent?: boolean } = {}) => {
    if (!canEdit || !ws) { toast("👁 شما فقط دسترسی مشاهده دارید", "err"); return false; }
    const undoOps: Op[] = [];
    for (const op of ops) {
      const cur = dataRef.current[op.c]?.find((x: any) => x.id === op.id);
      if (op.t === "set" || op.t === "up") undoOps.push(cur ? { t: "set", c: op.c, id: op.id, d: cur } : { t: "del", c: op.c, id: op.id });
      if (op.t === "del" && cur) undoOps.push({ t: "set", c: op.c, id: op.id, d: cur });
    }
    try {
      const run = async (list: Op[]) => {
        const b = writeBatch(db);
        list.forEach(op => { const r = doc(db, "workspaces", ws, op.c, op.id); if (op.t === "del") b.delete(r); else if (op.t === "up") b.set(r, op.d, { merge: true }); else b.set(r, { ...op.d, id: op.id }); });
        await b.commit();
      };
      await run(ops);
      if (!opts.silent) { if (opts.undo !== false && undoOps.length) toast(msg, "ok", { label: "بازگردانی ↩️", fn: () => run(undoOps).then(() => toast("↩️ بازگردانده شد", "info")) }); else toast(msg); }
      return true;
    } catch { toast(online ? "❌ خطا در ذخیره — دسترسی یا Rules را بررسی کنید" : "🟠 آفلاین — بعد از اتصال سینک می‌شود", "err"); return false; }
  }, [canEdit, ws, online, toast]);

  const signIn = useCallback(async () => {
    if (!configured) { toast("⚠️ ابتدا کانفیگ Firebase را در lib/firebase.ts وارد کنید", "err"); return; }
    if (!navigator.onLine) { toast("🟠 ورود اولیه به اینترنت نیاز دارد", "err"); return; }
    try { await googleSignIn(); } catch (e: any) { if (e?.code === "auth/unauthorized-domain") toast("⚠️ دامنه سایت را در Firebase → Authorized domains اضافه کنید", "err"); else toast("❌ ورود ناموفق بود — دوباره تلاش کنید", "err"); }
  }, [toast]);
  const logout = useCallback(async () => { await signOut(auth); location.href = "/login"; }, []);
  const install = useCallback(async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; if (r.outcome === "accepted") toast("📲 برنامه نصب شد!"); setInstallEvt(null); }
    else toast("📲 در موبایل: منوی مرورگر → «افزودن به صفحه اصلی» / در کامپیوتر: آیکون نصب نوار آدرس", "info");
  }, [installEvt, toast]);

  const demoCount = COLLS.reduce((a, c) => a + data[c].filter((x: any) => x.demo).length, 0);
  const wipeAll = useCallback(async () => {
    if (!isOwner || !ws) { toast("فقط مالک می‌تواند همه داده‌ها را پاک کند", "err"); return; }
    try {
      let total = 0;
      for (const c of COLLS) {
        const snap = await getDocs(collection(db, "workspaces", ws, c));
        const docs = snap.docs;
        for (let i = 0; i < docs.length; i += 400) {
          const b = writeBatch(db);
          const chunk = docs.slice(i, i + 400);
          chunk.forEach(d => b.delete(d.ref));
          await b.commit();
          total += chunk.length;
        }
      }
      toast(total ? `🗑️ ${fa(total)} رکورد برای همیشه پاک شد` : "داده‌ای برای پاک کردن نبود", "info");
    } catch { toast("❌ پاک کردن ناموفق بود — دسترسی/Rules را بررسی کنید", "err"); }
  }, [isOwner, ws, toast]);
  const wipeDemo = wipeAll;

  const ready = authReady && (!user || profileReady);
  const value = { user, profile, ready, online, theme, setTheme: setThemeState, tabs, canEdit, isOwner, isSuper, ws, emailOn, data, settings, setSettings, demoCount, wipeDemo, wipeAll, toast, commit, signIn, logout, install, canInstall: !!installEvt, invite, configured, biz: settings?.businessName || "شرکت گچساران بادغیس" };
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="fixed bottom-20 lg:bottom-5 left-4 z-[120] flex flex-col gap-2 max-w-[92vw] no-print">
        {toasts.map(t => (
          <div key={t.id} className={`animate-pop flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold shadow-card border backdrop-blur bg-surface/95 ${t.tone === "err" ? "border-red/40 text-red" : t.tone === "info" ? "border-blue/40 text-ink" : "border-green/40 text-ink"}`}>
            <span>{t.msg}</span>
            {t.action && <button onClick={() => { t.action!.fn(); setToasts(x => x.filter(y => y.id !== t.id)); }} className="shrink-0 rounded-lg bg-brand/15 text-brand px-2.5 py-1 text-xs hover:bg-brand/25">{t.action.label}</button>}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
