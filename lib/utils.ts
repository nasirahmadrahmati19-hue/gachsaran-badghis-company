// @ts-ignore
import jalaali from "jalaali-js";

export const CURRENCIES = ["AFN", "USD", "EUR", "IRR", "PKR"] as const;
export const CHART = ["#F2B33D", "#12A5A5", "#3E63DD", "#D6409F", "#2F9E44", "#E5484D", "#7C5CFC", "#F59E0B"];

export const TABS = [
  { key: "accounts", label: "حسابات", icon: "📊", path: "/accounts" },
  { key: "customers", label: "مشتریان", icon: "👥", path: "/customers" },
  { key: "warehouse", label: "گدام", icon: "🌾", path: "/warehouse" },
  { key: "journal", label: "روزنامچه", icon: "📒", path: "/journal" },
  { key: "invoices", label: "فاکتور", icon: "🧾", path: "/invoices" },
  { key: "shareholders", label: "سهام‌داران", icon: "🤝", path: "/shareholders" },
  { key: "expenses", label: "مصارف", icon: "💸", path: "/expenses" }
] as const;
export type TabKey = (typeof TABS)[number]["key"];
export const tabForColl = (c: string) => (c === "loans" ? "accounts" : c);

const FA = "۰۱۲۳۴۵۶۷۸۹";
export const faDigits = (s: string | number) => String(s).replace(/[0-9]/g, d => FA[+d]);
export const enDigits = (s: string) =>
  String(s).replace(/[۰-۹]/g, d => String(FA.indexOf(d))).replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

export const fa = (n: number | string | null | undefined, dec = 0) => {
  const v = Number(n || 0);
  const s = v.toLocaleString("en-US", { maximumFractionDigits: dec, minimumFractionDigits: 0 });
  return faDigits(s).replace(/,/g, "٬");
};
export const money = (n: number, cur = "AFN") => `${fa(n)} ${cur}`;
export const pct = (n: number) => `${fa(n, 1)}٪`;

export const nid = () =>
  (typeof crypto !== "undefined" && crypto.randomUUID)
    ? crypto.randomUUID().replace(/-/g, "").slice(0, 20)
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const inviteCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
};

// ── تاریخ شمسی ──
export const todayJ = () => {
  const d = new Date();
  const j = jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return j; // {jy,jm,jd}
};
export const jStr = (j?: { jy: number; jm: number; jd: number }) => {
  const t = j || todayJ();
  return `${t.jy}/${String(t.jm).padStart(2, "0")}/${String(t.jd).padStart(2, "0")}`;
};
export const jFa = (s: string) => faDigits(s || "");
export const jValid = (s: string) => {
  const m = enDigits(s).match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!m) return false;
  return jalaali.isValidJalaaliDate(+m[1], +m[2], +m[3]);
};
export const jAddDays = (days: number) => {
  const t = todayJ();
  const g = jalaali.toGregorian(t.jy, t.jm, t.jd);
  const d = new Date(g.gy, g.gm - 1, g.gd + days);
  return jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
};
export const jMonthKey = () => { const t = todayJ(); return `${t.jy}/${String(t.jm).padStart(2, "0")}`; };
export const WEEKDAYS = ["یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه"];
export const weekdayOf = (offset: number) => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return WEEKDAYS[d.getDay()];
};
export const sum = (arr: any[], f: (x: any) => number) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
