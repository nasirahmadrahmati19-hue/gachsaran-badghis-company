"use client";
import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, collection, onSnapshot, query, orderBy, getDoc, setDoc, updateDoc, writeBatch, arrayUnion } from "firebase/firestore";
import { auth, db, SUPER, WEB3FORMS_KEY, emailOn, configured, googleSignIn, getRedirectResult, signOut } from "./firebase";
import { TABS, TabKey, tabForColl, nid, jStr, jAddDays } from "./utils";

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
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: WEB3FORMS_KEY,
        subject: "🔔 درخواست دسترسی جدید — برنامه گچساران بادغیس",
        from_name: "برنامه گچساران بادغیس",
        replyto: email,
        message: `درخواست جدید برای استفاده از برنامه:\n\nنام: ${name}\nجیمیل: ${email}\nزمان: ${new Date().toLocaleString("fa-IR")}\n\nبرای تأیید: برنامه را باز کنید → 🔐 مدیریت دسترسی → درخواست‌های ورود → ✅ تأیید`
      })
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
  const [invite, setInvite] = useState<string>("");
  const [installEvt, setInstallEvt] = useState<any>(null);
  const dataRef = useRef(data); dataRef.current = data;
  const seedLock = useRef(false);

  const toast = useCallback((msg: string, tone: Toast["tone"] = "ok", action?: Toast["action"]) => {
    const id = nid();
    setToasts(t => [...t.slice(-3), { id, msg, tone, action }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), action ? 8000 : 4200);
  }, []);

  useEffect(() => {
    const saved = (localStorage.getItem("theme") as any) || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    setThemeState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => { setOnline(true); toast("🟢 اتصال برقرار شد — داده‌ها سینک می‌شوند", "info"); };
    const off = () => { setOnline(false); toast("🟠 آفلاین شدید — تغییرات ذخیره و بعداً سینک می‌شود", "info"); };
    window.addEventListener("online", on); window.addEventListener("offline", off);
    const bip = (e: any) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener("beforeinstallprompt", bip);
    const inv = new URLSearchParams(location.search).get("invite");
    if (inv) { localStorage.setItem("invite", inv); setInvite(inv); }
    else setInvite(localStorage.getItem("invite") || "");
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

  // پروفایل: مالک کل / مالک شخصی / همکار دعوت‌شده / در انتظار تأیید
  useEffect(() => {
    if (!user) return;
    setProfileReady(false);
    let unsub: any = () => {};
    let cancelled = false;
    (async () => {
      const ref = doc(db, "users", user.uid);
      const em = (user.email || "").toLowerCase();
      const base = { email: em, name: user.displayName || em.split("@")[0], photo: user.photoURL || "", lastSeen: Date.now() };
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        const code = localStorage.getItem("invite") || "";
        let created = false;
        if (code) {
          try {
            const g = await getDoc(doc(db, "grants", code));
            const gd: any = g.exists() ? g.data() : null;
            const ok = gd && gd.active && (gd.expiresAt === 0 || gd.expiresAt > Date.now()) && (gd.maxUses === 0 || (gd.uses || 0) < gd.maxUses);
            if (ok) {
              await setDoc(ref, { ...base, role: "member", workspace: gd.workspace, tabs: gd.tabs, canEdit: !!gd.canEdit, grantCode: code, active: true, createdAt: Date.now() });
              await updateDoc(doc(db, "grants", code), { uses: (gd.uses || 0) + 1, usedBy: arrayUnion(em) }).catch(() => {});
              localStorage.removeItem("invite"); setInvite(""); created = true;
              toast("✅ خوش آمدید! به فضای کاری دعوت‌کننده متصل شدید");
            } else toast("⚠️ لینک دعوت نامعتبر یا منقضی است", "err");
          } catch { /* rules */ }
        }
        if (!created) {
          if (em === SUPER) {
            await setDoc(ref, { ...base, role: "owner", workspace: em, tabs: ALL_TABS, canEdit: true, active: true, createdAt: Date.now() });
          } else {
            await setDoc(ref, { ...base, role: "pending", workspace: em, tabs: [], canEdit: false, active: true, createdAt: Date.now() });
            const sent = await notifyAdmin(base.name, em);
            toast(sent ? "📨 درخواست شما به ایمیل مدیر ارسال شد" : "📨 درخواست شما ثبت شد — در انتظار تأیید مدیر", "info");
          }
        }
      } else {
        await updateDoc(ref, { name: base.name, photo: base.photo, lastSeen: Date.now() }).catch(() => {});
      }
      if (cancelled) return;
      unsub = onSnapshot(ref, s => { setProfile(s.exists() ? s.data() : null); setProfileReady(true); }, () => setProfileReady(true));
    })().catch(() => { setProfileReady(true); toast("خطا در خواندن پروفایل — Rules را بررسی کنید", "err"); });
    return () => { cancelled = true; unsub(); };
  }, [user, toast]);

  // داده‌های زندهٔ فضای کاری خود کاربر
  useEffect(() => {
    const usable = profile && (profile.role === "owner" || profile.role === "member") && profile.active !== false;
    if (!user || !profileReady || !usable || !ws) { setData(emptyData()); setSettings({}); return; }
    const unsubs: any[] = [];
    COLLS.filter(c => tabs.includes(tabForColl(c) as TabKey)).forEach(c => {
      unsubs.push(onSnapshot(query(collection(db, "workspaces", ws, c), orderBy("ts", "desc")),
        s => setData(d => ({ ...d, [c]: s.docs.map(x => ({ id: x.id, ...x.data() })) })), () => {}));
    });
    unsubs.push(onSnapshot(doc(db, "workspaces", ws, "meta", "settings"), s => setSettings(s.exists() ? s.data() : {}), () => {}));
    return () => unsubs.forEach(u => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profileReady, profile?.role, profile?.active, ws, tabs.join(",")]);

  // داده نمونه برای هر مالک تازه‌تأییدشده
  useEffect(() => {
    if (!isOwner || !profileReady || !ws || settings?.seeded || seedLock.current) return;
    if (COLLS.some(c => data[c].length > 0)) { setDoc(doc(db, "workspaces", ws, "meta", "settings"), { seeded: true }, { merge: true }); return; }
    seedLock.current = true;
    seedDemo(ws).then(() => toast("🌾 داده‌های نمونه بارگذاری شد — از تب حسابات قابل پاک کردن است", "info")).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner, profileReady, ws, settings?.seeded, data]);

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
        list.forEach(op => {
          const r = doc(db, "workspaces", ws, op.c, op.id);
          if (op.t === "del") b.delete(r);
          else if (op.t === "up") b.set(r, op.d, { merge: true });
          else b.set(r, { ...op.d, id: op.id });
        });
        await b.commit();
      };
      await run(ops);
      if (!opts.silent) {
        if (opts.undo !== false && undoOps.length) toast(msg, "ok", { label: "بازگردانی ↩️", fn: () => run(undoOps).then(() => toast("↩️ بازگردانده شد", "info")) });
        else toast(msg);
      }
      return true;
    } catch {
      toast(online ? "❌ خطا در ذخیره — دسترسی یا Rules را بررسی کنید" : "🟠 آفلاین — بعد از اتصال سینک می‌شود", "err");
      return false;
    }
  }, [canEdit, ws, online, toast]);

  const signIn = useCallback(async () => {
    if (!configured) { toast("⚠️ ابتدا کانفیگ Firebase را در lib/firebase.ts وارد کنید", "err"); return; }
    if (!navigator.onLine) { toast("🟠 ورود اولیه به اینترنت نیاز دارد", "err"); return; }
    try { await googleSignIn(); }
    catch (e: any) {
      if (e?.code === "auth/unauthorized-domain") toast("⚠️ دامنه سایت را در Firebase → Authorized domains اضافه کنید", "err");
      else toast("❌ ورود ناموفق بود — دوباره تلاش کنید", "err");
    }
  }, [toast]);

  const logout = useCallback(async () => { await signOut(auth); location.href = "/login"; }, []);
  const install = useCallback(async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; if (r.outcome === "accepted") toast("📲 برنامه نصب شد!"); setInstallEvt(null); }
    else toast("📲 در موبایل: منوی مرورگر → «افزودن به صفحه اصلی» / در کامپیوتر: آیکون نصب نوار آدرس", "info");
  }, [installEvt, toast]);

  const demoCount = COLLS.reduce((a, c) => a + data[c].filter((x: any) => x.demo).length, 0);
  const wipeDemo = useCallback(async () => {
    const ops: Op[] = [];
    COLLS.forEach(c => data[c].filter((x: any) => x.demo).forEach((x: any) => ops.push({ t: "del", c, id: x.id })));
    if (ops.length) await commit(ops, "🗑️ داده‌های نمونه پاک شد");
  }, [data, commit]);

  const ready = authReady && (!user || profileReady);
  const value = {
    user, profile, ready, online, theme, setTheme: setThemeState, tabs, canEdit, isOwner, isSuper, ws, emailOn,
    data, settings, setSettings, demoCount, wipeDemo, toast, commit, signIn, logout,
    install, canInstall: !!installEvt, invite, configured, biz: settings?.businessName || "شرکت گچساران بادغیس"
  };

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

async function seedDemo(ws: string) {
  const b = writeBatch(db);
  const put = (c: Coll, d: any) => b.set(doc(db, "workspaces", ws, c, d.id), d);
  const D = (n: number) => jStr(jAddDays(-n));
  const T = (n: number) => Date.now() - n * 86400000;
  [
    { id: nid(), name: "احمد ولی", phone: "0799123456", note: "خریدار عمده گندم", cash: 12500, debt: 0, loanRequest: 0, ts: T(9) },
    { id: nid(), name: "حاجی نعمت‌الله", phone: "0700554433", note: "بازار هرات", cash: 0, debt: 18000, loanRequest: 25000, ts: T(8) },
    { id: nid(), name: "بی‌بی گلثوم", phone: "0777889900", note: "", cash: 5200, debt: 0, loanRequest: 0, ts: T(7) },
    { id: nid(), name: "شرکت آریانا", phone: "0744001122", note: "قرارداد سالانه", cash: 30000, debt: 40000, loanRequest: 0, ts: T(6) }
  ].forEach(c => put("customers", { ...c, demo: true }));
  [
    { id: nid(), kind: "in", bori: 1200, variety: "گندم درجه یک", party: "خرید هرات", dateJ: D(6), note: "رسید خرید", ts: T(6) },
    { id: nid(), kind: "in", bori: 800, variety: "گندم درجه دو", party: "دهن‌پشت", dateJ: D(4), note: "", ts: T(4) },
    { id: nid(), kind: "out", bori: 350, variety: "گندم درجه یک", party: "احمد ولی", dateJ: D(2), note: "فاکتور ۱", ts: T(2) },
    { id: nid(), kind: "out", bori: 200, variety: "گندم درجه دو", party: "شرکت آریانا", dateJ: D(1), note: "فاکتور ۲", ts: T(1) }
  ].forEach(m => put("warehouse", { ...m, demo: true }));
  const J = (n: number, title: string, type: string, amount: number, source: string, kind = "money", bori = 0) =>
    put("journal", { id: nid(), dateJ: D(n), title, type, amount, currency: "AFN", source, kind, bori, note: "", ts: T(n), demo: true });
  J(9, "دریافت پول از احمد ولی", "in", 12500, "customers");
  J(8, "قرض به حاجی نعمت‌الله", "out", 18000, "customers");
  J(7, "دریافت پول از بی‌بی گلثوم", "in", 5200, "customers");
  J(6, "ورود ۱٬۲۰۰ بوجی گندم درجه یک", "in", 0, "warehouse", "goods", 1200);
  J(6, "سرمایه‌گذاری نورزاد", "in", 250000, "shareholders");
  J(5, "سرمایه‌گذاری رحمتی", "in", 150000, "shareholders");
  J(5, "قرض از حاجی صابر", "in", 50000, "accounts");
  J(4, "ورود ۸۰۰ بوجی گندم درجه دو", "in", 0, "warehouse", "goods", 800);
  J(4, "کرایه گدام", "out", 15000, "expenses");
  J(3, "معاش کارگر", "out", 12000, "expenses");
  J(2, "فاکتور ۱ — احمد ولی", "in", 33250, "invoices");
  J(2, "خروج ۳۵۰ بوجی (فاکتور ۱)", "out", 0, "warehouse", "goods", 350);
  J(1, "فاکتور ۲ — شرکت آریانا", "in", 17000, "invoices");
  J(1, "خروج ۲۰۰ بوجی (فاکتور ۲)", "out", 0, "warehouse", "goods", 200);
  J(1, "ترانسپورت", "out", 4500, "expenses");
  J(0, "متفرقه", "out", 1800, "expenses");
  put("invoices", { id: nid(), no: 1, customerName: "احمد ولی", bori: 350, price: 95, currency: "AFN", discount: 0, total: 33250, dateJ: D(2), variety: "گندم درجه یک", ts: T(2), demo: true });
  put("invoices", { id: nid(), no: 2, customerName: "شرکت آریانا", bori: 200, price: 85, currency: "AFN", discount: 0, total: 17000, dateJ: D(1), variety: "گندم درجه دو", ts: T(1), demo: true });
  [{ name: "نورزاد", amount: 250000 }, { name: "رحمتی", amount: 150000 }, { name: "کریمی", amount: 100000 }].forEach((s, i) =>
    put("shareholders", { id: nid(), ...s, currency: "AFN", dateJ: D(6 - i), note: "", order: i, ts: T(6 - i), demo: true }));
  [{ title: "کرایه گدام", category: "کرایه", amount: 15000, n: 4 }, { title: "معاش کارگر", category: "معاش", amount: 12000, n: 3 }, { title: "ترانسپورت", category: "ترانسپورت", amount: 4500, n: 1 }, { title: "متفرقه", category: "متفرقه", amount: 1800, n: 0 }].forEach(e =>
    put("expenses", { id: nid(), title: e.title, category: e.category, amount: e.amount, currency: "AFN", dateJ: D(e.n), note: "", ts: T(e.n), demo: true }));
  put("loans", { id: nid(), party: "حاجی صابر", amount: 50000, paid: 0, currency: "AFN", dateJ: D(5), note: "قرض نقدی", ts: T(5), demo: true });
  b.set(doc(db, "workspaces", ws, "meta", "settings"), { seeded: true, businessName: "شرکت گچساران بادغیس" }, { merge: true });
  await b.commit();
}
