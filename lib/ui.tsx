"use client";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { enDigits, faDigits, jStr, jValid } from "./utils";

export const cx = (...a: any[]) => a.filter(Boolean).join(" ");

export function Btn({ children, onClick, variant = "solid", className = "", disabled, type = "button", title, size = "md" }: any) {
  const v: any = {
    solid: "bg-brand text-white hover:bg-brand/90 active:scale-[.98]",
    soft: "bg-brand/10 text-brand hover:bg-brand/15",
    ghost: "text-mute hover:text-ink hover:bg-ink/5",
    danger: "bg-red/10 text-red hover:bg-red/15",
    dark: "bg-ink text-paper hover:opacity-90"
  };
  const s: any = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-5 py-3 text-base" };
  return <button type={type} title={title} disabled={disabled} onClick={onClick} className={cx("inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-all duration-150 disabled:opacity-40 disabled:pointer-events-none", v[variant], s[size], className)}>{children}</button>;
}

export const IconBtn = ({ children, onClick, title, className = "" }: any) => (
  <button type="button" title={title} onClick={onClick} className={cx("w-10 h-10 rounded-xl grid place-items-center text-base text-mute hover:text-ink hover:bg-ink/5 active:scale-90 transition-all", className)}>{children}</button>
);

export function ActionsMenu({ items, className = "" }: any) {
  const list = (items || []).filter(Boolean);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  if (!list.length) return null;
  return (
    <div className={cx("relative shrink-0", className)} ref={ref}>
      <button type="button" title="گزینه‌ها" onClick={e => { e.stopPropagation(); setOpen((o: boolean) => !o); }}
        className={cx("w-10 h-10 rounded-xl grid place-items-center text-lg font-black transition-all active:scale-90", open ? "bg-brand/10 text-brand" : "text-mute hover:text-ink hover:bg-ink/5")}>⋮</button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-[60] min-w-[180px] rounded-2xl bg-surface border border-line shadow-lift p-1.5 animate-pop">
          {list.map((it: any, i: number) => (
            <button key={i} type="button" onClick={e => { e.stopPropagation(); setOpen(false); it.onClick?.(); }}
              className={cx("w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-right transition-colors", it.tone === "danger" ? "text-red hover:bg-red/10" : "text-ink hover:bg-ink/5")}>
              <span className="text-base opacity-80">{it.icon}</span><span className="flex-1">{it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export const Field = ({ label, children, hint }: any) => (
  <label className="block">
    <span className="block text-[13px] font-bold text-ink mb-2">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-mute mt-1.5">{hint}</span>}
  </label>
);

const inputCls = "w-full rounded-xl bg-raise border border-line px-4 py-3 text-[15px] text-ink placeholder:text-mute/50 outline-none focus:border-brand focus:bg-surface transition-all";

export const Input = ({ label, value, onChange, placeholder, className = "", hint }: any) => (
  <Field label={label} hint={hint}><input value={value ?? ""} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={cx(inputCls, className)} /></Field>
);

const groupRaw = (raw: string) => {
  if (!raw) return "";
  const neg = raw.startsWith("-"); const body = neg ? raw.slice(1) : raw;
  const hasDot = body.includes("."); const [int, dec] = body.split(".");
  const g = (int || "").replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return (neg ? "-" : "") + faDigits(g + (hasDot ? "." + (dec || "") : ""));
};

export function NumInput({ label, value, onChange, suffix, hint }: any) {
  const [txt, setTxt] = useState(value ? groupRaw(String(value)) : "");
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setTxt(value ? groupRaw(String(value)) : ""); }, [value]);
  return (
    <Field label={label} hint={hint}>
      <div className="relative">
        <input inputMode="decimal" dir="ltr" value={txt} placeholder="۰"
          onFocus={() => (focused.current = true)} onBlur={() => (focused.current = false)}
          onChange={e => { const raw = enDigits(e.target.value).replace(/[^\d.\-]/g, ""); setTxt(groupRaw(raw)); onChange(raw === "" || raw === "-" ? 0 : parseFloat(raw) || 0); }}
          className={cx(inputCls, "text-left font-bold", suffix && "pl-16")} />
        {suffix && <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-mute">{suffix}</span>}
      </div>
    </Field>
  );
}

export function JDateInput({ label, value, onChange }: any) {
  const [txt, setTxt] = useState(value || jStr());
  useEffect(() => setTxt(value || jStr()), [value]);
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <input dir="ltr" inputMode="numeric" value={faDigits(txt)} placeholder="۱۴۰۵/۰۹/۱۹"
          onChange={e => { let raw = enDigits(e.target.value).replace(/[^\d]/g, "").slice(0, 8); let f = raw; if (raw.length > 4) f = raw.slice(0, 4) + "/" + raw.slice(4); if (raw.length > 6) f = raw.slice(0, 4) + "/" + raw.slice(4, 6) + "/" + raw.slice(6); setTxt(f); onChange(f); }}
          className={cx(inputCls, "text-left", txt && !jValid(txt) && "border-red")} />
        <Btn variant="soft" className="shrink-0" onClick={() => { setTxt(jStr()); onChange(jStr()); }}>امروز</Btn>
      </div>
    </Field>
  );
}

export const Sel = ({ label, value, onChange, options, className = "", hint }: any) => (
  <Field label={label} hint={hint}>
    <select value={value} onChange={e => onChange(e.target.value)} className={cx(inputCls, "cursor-pointer appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%237A746C%22 stroke-width=%222%22><path d=%22M6 9l6 6 6-6%22/></svg>')] bg-[length:18px] bg-[left_14px_center] bg-no-repeat pl-10", className)}>
      {options.map((o: any) => <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  </Field>
);

export const Toggle = ({ checked, onChange, label }: any) => (
  <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-3 group py-1">
    <span className={cx("w-12 h-7 rounded-full p-1 transition-colors duration-200 shrink-0", checked ? "bg-brand" : "bg-line")}>
      <span className={cx("block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200", checked ? "-translate-x-5" : "translate-x-0")} />
    </span>
    {label && <span className="text-sm font-bold text-ink">{label}</span>}
  </button>
);

export const Chip = ({ active, onClick, children }: any) => (
  <button type="button" onClick={onClick} className={cx("px-3.5 py-2 rounded-xl text-[13px] font-bold transition-all active:scale-95 whitespace-nowrap", active ? "bg-brand text-white" : "bg-raise text-mute hover:text-ink hover:bg-ink/5")}>{children}</button>
);

export const Badge = ({ children, tone = "gold" }: any) => {
  const t: any = { gold: "bg-brand/10 text-brand", green: "bg-green/10 text-green", red: "bg-red/10 text-red", blue: "bg-blue/10 text-blue", mag: "bg-mag/10 text-mag", mute: "bg-ink/5 text-mute" };
  return <span className={cx("inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold", t[tone])}>{children}</span>;
};

export function Stat({ icon, label, value, sub, hue = "#D97706", locked, delay = 0 }: any) {
  return (
    <div className="rounded-2xl bg-surface border border-line p-4 animate-fadeUp" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-base opacity-70">{locked ? "🔒" : icon}</span>
        <span className="text-[12px] font-bold text-mute">{label}</span>
      </div>
      {locked ? <div className="text-sm font-bold text-mute/60">—</div> : <>
        <div className="text-[22px] font-black text-ink leading-tight">{value}</div>
        {sub && <div className="mt-1 text-[11px] text-mute leading-relaxed">{sub}</div>}
      </>}
    </div>
  );
}

export const Card = ({ children, className = "", title, action, delay = 0 }: any) => (
  <section className={cx("rounded-2xl bg-surface border border-line animate-fadeUp", className)} style={{ animationDelay: `${delay}ms` }}>
    {(title || action) && <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-line"><h3 className="font-black text-ink text-[15px]">{title}</h3>{action}</header>}
    <div className="p-5">{children}</div>
  </section>
);

export const PageHead = ({ icon, title, sub, children }: any) => (
  <div className="flex flex-wrap items-center justify-between gap-4 mb-6 animate-fadeUp">
    <div className="min-w-0">
      <h1 className="text-[26px] lg:text-[30px] font-black text-ink flex items-center gap-2.5 leading-tight"><span className="text-2xl">{icon}</span>{title}</h1>
      {sub && <p className="text-[13px] text-mute mt-1.5">{sub}</p>}
    </div>
    <div className="flex items-center gap-2 flex-wrap">{children}</div>
  </div>
);

export const SearchBox = ({ value, onChange, placeholder = "جستجو…" }: any) => (
  <div className="relative flex-1 min-w-[200px]">
    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-mute text-sm">🔍</span>
    <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={cx(inputCls, "!pr-11")} />
  </div>
);

export const SortBtn = ({ label, k, sort, setSort }: any) => (
  <button type="button" onClick={() => setSort((s: any) => ({ k, dir: s.k === k && s.dir === "desc" ? "asc" : "desc" }))} className={cx("inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-bold transition-colors", sort.k === k ? "bg-brand/10 text-brand" : "text-mute hover:text-ink hover:bg-ink/5")}>
    {label}<span className="text-[10px]">{sort.k === k ? (sort.dir === "desc" ? "↓" : "↑") : "↕"}</span>
  </button>
);

export const Empty = ({ icon = "📦", title, sub, action }: any) => (
  <div className="text-center py-14 animate-pop">
    <div className="text-4xl mb-4 opacity-40">{icon}</div>
    <div className="font-black text-ink text-[15px]">{title}</div>
    {sub && <div className="text-[13px] text-mute mt-2 max-w-xs mx-auto leading-relaxed">{sub}</div>}
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

export const Expander = ({ open, children }: any) => (
  <div className={cx("grid transition-all duration-300", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}><div className="overflow-hidden">{children}</div></div>
);

function useMounted() { const [m, setM] = useState(false); useEffect(() => setM(true), []); return m; }

export function Modal({ open, onClose, title, children, wide }: any) {
  const m = useMounted();
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); if (open) window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [open, onClose]);
  if (!m || !open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm animate-pop" onClick={onClose} />
      <div className={cx("relative w-full bg-surface sm:rounded-3xl rounded-t-3xl shadow-lift animate-pop max-h-[92dvh] overflow-y-auto", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <div className="sm:hidden flex justify-center pt-3"><div className="w-10 h-1 rounded-full bg-line" /></div>
        <header className="sticky top-0 bg-surface/95 backdrop-blur flex items-center justify-between px-5 py-4 border-b border-line z-10">
          <h3 className="font-black text-ink text-[16px]">{title}</h3><IconBtn onClick={onClose} title="بستن">✕</IconBtn>
        </header>
        <div className="p-5 pb-8">{children}</div>
      </div>
    </div>, document.body);
}

export function Drawer({ open, onClose, title, children }: any) {
  const m = useMounted();
  if (!m || !open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[85]">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm animate-pop" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-full sm:max-w-lg bg-surface shadow-lift overflow-y-auto animate-slideIn">
        <header className="sticky top-0 bg-surface/95 backdrop-blur flex items-center justify-between px-5 py-4 border-b border-line z-10 no-print">
          <h3 className="font-black text-ink text-[16px]">{title}</h3><IconBtn onClick={onClose} title="بستن">✕</IconBtn>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>, document.body);
}
