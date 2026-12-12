"use client";
import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { usePathname } from "next/navigation";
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
const EMPTY: Data = { customers: [], warehouse: [], journal: [], invoices: [], shareholders: [], expenses: [], loans: [] };
const Ctx = createContext<any>(null);
export const useApp = () => useContext(Ctx);

async function notifyAdmin(name: string, email: string) {
  if (!emailOn) return false;
  try {
    const r = await fetch("https://api.web3forms.com/submit", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject: "🔔 درخواست دسترسی — شرکت گچساران بادغیس", from_name: "برنامه گچساران بادغیس", replyto: email, message: `نام: ${name}\nجیمیل: ${email}\n\nبرای تأیید: 🔐 دسترسی‌ها → درخواست‌های ورود` })
    });
    return r.ok;
  } catch { return false; }
}

export function AppProvider({ children }: any) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!configured);
  const [profile, setProfile] = useState<any>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [data, setData] = useState<Data>(EMPTY);
  const [settings, setSettings] = useState<any>({});
  const [online, setOnline] = useState(true);
  const [theme, setThemeState] = useState<"dark" | "light">(() =>
    typeof window === "undefined" ? "dark" : ((localStorage.getItem("theme") as any) || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"))
  );
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [inviteCode, setInviteCode] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [installEvt, setInstallEvt] = useState<any>(null);

  const dataRef = useRef(data); dataRef.current = data;
  const toastRef = useRef<any>(null);
  const triedRef = useRef("");

  const toast = useCallback((msg: string, tone: Toast["tone"] = "ok", action?: Toast["action"]) => {
    const id = nid();
    setToasts(t => [...t.slice(-2), { id, msg, tone, action }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), action ? 7000 : 3400);
  }, []);
  toastRef.current = toast;

  useEffect(() => { document.documentElement.classList.toggle("dark", theme === "dark"); localStorage.setItem("theme", theme); }, [theme]);

  const captureInvite = useCallback(() => {
    if (typeof window === "undefined") return "";
    const q = new URLSearchParams(location.search).get("invite");
    if (q) { localStorage.setItem("invite", q); setInviteCode(q); return q; }
    const saved = localStorage.getItem("invite") || "";
    setInviteCode(saved);
    return saved;
  }, []);

  useEffect(() => { captureInvite(); }, [pathname, captureInvite]);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    const bip = (e: any) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener("beforeinstallprompt", bip);
    if ("serviceWorker" in navigator && location.hostname !== "localhost") navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); window.removeEventListener("beforeinstallprompt", bip); };
  }, []);

  useEffect(() => {
    if (!configured) return;
    getRedirectResult(auth).catch(() => {});
    return onAuthStateChanged(auth, u => { setUser(u); setAuthReady(true); if (!u) { setProfile(null); setProfileReady(true); } });
  }, []);

  const uid = user?.uid || "";
  const email = (user?.email || "").toLowerCase();
  const isSuper = !!email && email === SUPER;
  const role = profile?.role || "";
  const isOwner = role === "owner";
  const active = profile?.active !== false;
  const ws: string = profile?.workspace || email;
  const tabs: TabKey[] = useMemo(() => (isOwner ? (ALL_TABS as TabKey[]) : (profile?.tabs || [])), [isOwner, profile?.tabs]);
  const tabsKey = tabs.join(",");
  const canEdit = isOwner || (active && !!profile?.canEdit);

  const clearInvite = useCallback(() => { localStorage.removeItem("invite"); setInviteCode(""); triedRef.current = ""; }, []);

  const redeemInvite = useCallback(async (raw?: string) => {
    const code = (raw || inviteCode || localStorage.getItem("invite") || "").trim();
    if (!code) { toast("کد دعوت را وارد کنید", "err"); return false; }
    if (!user) { localStorage.setItem("invite", code); setInviteCode(code); toast("ابتدا با جیمیل وارد شوید", "info"); return false; }
    if (role === "owner") { toast("شما مالک هستید و نیازی به دعوت ندارید", "info"); clearInvite(); return false; }
    setRedeeming(true);
    try {
      const g = await getDoc(doc(db, "grants", code));
      const gd: any = g.exists() ? g.data() : null;
      const ok = gd && gd.active && (gd.expiresAt === 0 || gd.expiresAt > Date.now()) && (gd.maxUses === 0 || (gd.uses || 0) < gd.maxUses);
      if (!ok) { toast("⚠️ این لینک دعوت نامعتبر، منقضی یا غیرفعال است", "err"); setRedeeming(false); return false; }
      const em = (user.email || "").toLowerCase();
      await updateDoc(doc(db, "users", user.uid), {
        role: "member", workspace: gd.workspace, tabs: gd.tabs, canEdit: !!gd.canEdit,
        grantCode: code, active: true, joinedAt: Date.now(),
        name: user.displayName || em.split("@")[0], photo: user.photoURL || "", lastSeen: Date.now()
      });
      await updateDoc(doc(db, "grants", code), { uses: (gd.uses || 0) + 1, usedBy: arrayUnion(em) }).catch(() => {});
      clearInvite();
      toast(`✅ به فضای کاری ${gd.label || "دعوت‌کننده"} متصل شدید`);
      setRedeeming(false);
      return true;
    } catch {
      toast("❌ اتصال ناموفق بود — دوباره تلاش کنید", "err");
      setRedeeming(false);
      return false;
    }
  }, [inviteCode, user, role, toast, clearInvite]);

  useEffect(() => {
    if (!uid || !profileReady || role !== "pending" || !inviteCode) return;
    if (triedRef.current === inviteCode) return;
    triedRef.current = inviteCode;
    redeemInvite(inviteCode);
  }, [uid, profileReady, role, inviteCode, redeemInvite]);

  useEffect(() => {
    if (!uid) return;
    let unsub: any = () => {}; let cancelled = false;
    setProfileReady(false);
    (async () => {
      const ref = doc(db, "users", uid);
      const em = (user?.email || "").toLowerCase();
      const base = { email: em, name: user?.displayName || em.split("@")[0], photo: user?.photoURL || "", lastSeen: Date.now() };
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
              clearInvite(); created = true;
              toastRef.current?.("✅ به فضای کاری دعوت‌کننده متصل شدید");
            } else toastRef.current?.("⚠️ لینک دعوت نامعتبر یا منقضی است", "err");
          } catch {}
        }
        if (!created) {
          if (em === SUPER) await setDoc(ref, { ...base, role: "owner", workspace: em, tabs: ALL_TABS, canEdit: true, active: true, createdAt: Date.now() });
          else {
            await setDoc(ref, { ...base, role: "pending", workspace: em, tabs: [], canEdit: false, active: true, createdAt: Date.now() });
            const sent = await notifyAdmin(base.name, em);
            toastRef.current?.(sent ? "📨 درخواست به ایمیل مدیر ارسال شد" : "📨 درخواست ثبت شد — در انتظار تأیید", "info");
          }
        }
      } else await updateDoc(ref, { name: base.name, photo: base.photo, lastSeen: Date.now() }).catch(() => {});
      if (cancelled) return;
      unsub = onSnapshot(ref, s => { setProfile(s.exists() ? s.data() : null); setProfileReady(true); }, () => setProfileReady(true));
    })().catch(() => { setProfileReady(true); toastRef.current?.("خطا در خواندن پروفایل", "err"); });
    return () => { cancelled = true; unsub(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  useEffect(() => {
    const usable = (role === "owner" || role === "member") && active;
    if (!uid || !profileReady || !usable || !ws) { setData(EMPTY); setSettings({}); return; }
    const allow = tabsKey.split(",").filter(Boolean);
    const un: any[] = [];
    COLLS.filter(c => allow.includes(tabForColl(c))).forEach(c => {
      un.push(onSnapshot(query(collection(db, "workspaces", ws, c), orderBy("ts", "desc")),
        s => { const rows = s.docs.map(x => ({ id: x.id, ...x.data() })); setData(d => ({ ...d, [c]: rows })); }, () => {}));
    });
    un.push(onSnapshot(doc(db, "workspaces", ws, "meta", "settings"), s => setSettings(s.exists() ? s.data() : {}), () => {}));
    return () => un.forEach(u => u());
  }, [uid, profileReady, role, active, ws, tabsKey]);

  const commit = useCallback(async (ops: Op[], msg = "✅ ثبت شد", opts: { undo?: boolean; silent?: boolean } = {}) => {
    if (!canEdit || !ws) { toast("👁 فقط دسترسی مشاهده دارید", "err"); return false; }
    const undoOps: Op[] = [];
    for (const op of ops) {
      const cur = dataRef.current[op.c]?.find((x: any) => x.id === op.id);
      if (op.t === "set" || op.t === "up") undoOps.push(cur ? { t: "set", c: op.c, id: op.id, d: cur } : { t: "del", c: op.c, id: op.id });
      if (op.t === "del" && cur) undoOps.push({ t: "set", c: op.c, id: op.id, d: cur });
    }
    const run = async (list: Op[]) => {
      const b = writeBatch(db);
      list.forEach(op => { const r = doc(db, "workspaces", ws, op.c, op.id); if (op.t === "del") b.delete(r); else if (op.t === "up") b.set(r, op.d, { merge: true }); else b.set(r, { ...op.d, id: op.id }); });
      await b.commit();
    };
    const prev = dataRef.current;
    const optimistic: any = { ...prev };
    ops.forEach(op => {
      if (op.t === "del") optimistic[op.c] = optimistic[op.c].filter((x: any) => x.id !== op.id);
      else {
        const i = optimistic[op.c].findIndex((x: any) => x.id === op.id);
        const merged = op.t === "up" ? { ...(optimistic[op.c][i] || {}), ...op.d, id: op.id } : { ...op.d, id: op.id };
        const arr = [...optimistic[op.c]];
        if (i >= 0) arr[i] = merged; else arr.unshift(merged);
        optimistic[op.c] = arr;
      }
    });
    setData(optimistic);
    try {
      await run(ops);
      if (!opts.silent) {
        if (opts.undo !== false && undoOps.length) toast(msg, "ok", { label: "بازگردانی ↩️", fn: () => run(undoOps).then(() => toast("↩️ بازگردانده شد", "info")) });
        else toast(msg);
      }
      return true;
    } catch {
      setData(prev);
      toast(online ? "❌ خطا در ذخیره" : "🟠 آفلاین — بعد از اتصال سینک می‌شود", "err");
      return false;
    }
  }, [canEdit, ws, online, toast]);

  const signIn = useCallback(async () => {
    if (!configured) { toast("⚠️ کانفیگ Firebase وارد نشده", "err"); return; }
    if (!navigator.onLine) { toast("🟠 ورود اولیه به اینترنت نیاز دارد", "err"); return; }
    captureInvite();
    try { await googleSignIn(); } catch (e: any) { toast(e?.code === "auth/unauthorized-domain" ? "⚠️ دامنه را در Authorized domains اضافه کنید" : "❌ ورود ناموفق", "err"); }
  }, [toast, captureInvite]);
  const logout = useCallback(async () => { await signOut(auth); location.href = "/login"; }, []);
  const install = useCallback(async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; if (r.outcome === "accepted") toast("📲 نصب شد"); setInstallEvt(null); }
    else toast("📲 منوی مرورگر → افزودن به صفحه اصلی", "info");
  }, [installEvt, toast]);

  const demoCount = useMemo(() => COLLS.reduce((a, c) => a + data[c].filter((x: any) => x.demo).length, 0), [data]);
  const wipeAll = useCallback(async () => {
    if (!isOwner || !ws) { toast("فقط مالک می‌تواند پاک کند", "err"); return; }
    try {
      let total = 0;
      for (const c of COLLS) {
        const snap = await getDocs(collection(db, "workspaces", ws, c));
        for (let i = 0; i < snap.docs.length; i += 400) {
          const b = writeBatch(db); const chunk = snap.docs.slice(i, i + 400);
          chunk.forEach(d => b.delete(d.ref)); await b.commit(); total += chunk.length;
        }
      }
      setData(EMPTY);
      toast(total ? `🗑️ ${fa(total)} رکورد پاک شد` : "داده‌ای نبود", "info");
    } catch { toast("❌ پاک کردن ناموفق", "err"); }
  }, [isOwner, ws, toast]);

  const ready = authReady && (!uid || profileReady);
  const biz = settings?.businessName || "شرکت گچساران بادغیس";

  const value = useMemo(() => ({
    user, profile, ready, online, theme, setTheme: setThemeState, tabs, canEdit, isOwner, isSuper, ws, emailOn,
    data, settings, setSettings, demoCount, wipeDemo: wipeAll, wipeAll, toast, commit, signIn, logout,
    install, canInstall: !!installEvt, invite: inviteCode, inviteCode, redeemInvite, redeeming, clearInvite, captureInvite, configured, biz
  }), [user, profile, ready, online, theme, tabs, canEdit, isOwner, isSuper, ws, data, settings, demoCount, wipeAll, toast, commit, signIn, logout, install, installEvt, inviteCode, redeemInvite, redeeming, clearInvite, captureInvite, biz]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="fixed bottom-24 lg:bottom-5 left-4 z-[120] flex flex-col gap-2 max-w-[92vw] no-print">
        {toasts.map(t => (
          <div key={t.id} className={`animate-pop flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold border shadow-lift bg-surface ${t.tone === "err" ? "border-red/40 text-red" : t.tone === "info" ? "border-line text-ink" : "border-green/40 text-ink"}`}>
            <span>{t.msg}</span>
            {t.action && <button onClick={() => { t.action!.fn(); setToasts(x => x.filter(y => y.id !== t.id)); }} className="shrink-0 rounded-lg bg-brand/10 text-brand px-2.5 py-1 text-xs">{t.action.label}</button>}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
