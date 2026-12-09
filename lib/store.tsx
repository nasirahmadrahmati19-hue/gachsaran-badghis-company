"use client";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { enDigits, faDigits, jStr, jValid } from "./utils";

export const cx = (...a: any[]) => a.filter(Boolean).join(" ");
export function Btn({ children, onClick, variant = "solid", className = "", disabled, type = "button", title }: any) {
  const v: any = {
    solid: "bg-gradient-to-l from-brand to-amber text-white shadow-glow hover:brightness-110 active:scale-[.97]",
    soft: "bg-brand/10 text-brand hover:bg-brand/20 border border-brand/25",
    ghost: "text-mute hover:text-ink hover:bg-ink/5",
    danger: "bg-red/10 text-red border border-red/25 hover:bg-red/20",
    dark: "bg-side text-wheat border border-white/10 hover:border-gold/40"
  };
  return <button type={type} title={title} disabled={disabled} onClick={onClick} className={cx("inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition-all duration-150 disabled:opacity-40 disabled:pointer-events-none", v[variant], className)}>{children}</button>;
}
export const IconBtn = ({ children, onClick, title, className = "" }: any) => (
  <button type="button" title={title} onClick={onClick} className={cx("w-9 h-9 rounded-xl grid place-items-center text-base hover:bg-ink/10 active:scale-90 transition-all", className)}>{children}</button>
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
      <button type="button" title="گزینه‌ها" aria-haspopup="menu" aria-expanded={open}
        onClick={e => { e.stopPropagation(); setOpen((o: boolean) => !o); }}
        className={cx("w-9 h-9 rounded-xl grid place-items-center text-lg font-black leading-none transition-all active:scale-90", open ? "bg-brand/15 text-brand" : "text-mute hover:text-ink hover:bg-ink/10")}>⋮</button>
      {open && (
        <div role="menu" className="absolute left-0 top-full mt-1 z-[60] min-w-[172px] rounded-xl bg-surface border border-line shadow-card p-1.5 animate-pop">
          {list.map((it: any, i: number) => (
            <button key={i} type="button" role="menuitem"
              onClick={e => { e.stopPropagation(); setOpen(false); it.onClick?.(); }}
              className={cx("w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-bold text-right transition-colors", it.tone === "danger" ? "text-red hover:bg-red/10" : "text-ink hover:bg-brand/10 hover:text-brand")}>
              <span className="text-base">{it.icon}</span><span className="flex-1">{it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export const Field = ({ label, children }: any) => (<label className="block"><span className="block text-xs font-bold text-mute mb-1.5">{label}</span>{children}</label>);
const inputCls = "w-full rounded-xl bg-raise border border-line px-3.5 py-2.5 text-sm text-ink placeholder:text-mute/60 outline-none focus:border-brand/60 focus:ring-2 focus:ring-brand/20 transition-all";
export const Input = ({ label, value, onChange, placeholder, className = "" }: any) => (
  <Field label={label}><input value={value ?? ""} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={cx(inputCls, className)} /></Field>
);
const groupRaw = (raw: string) => {
  if (!raw) return "";
  const neg = raw.startsWith("-"); const body = neg ? raw.slice(1) : raw;
  const hasDot = body.includes("."); const [int, dec] = body.split(".");
  const g = (int || "").replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return (neg ? "-" : "") + faDigits(g + (hasDot ? "." + (dec || "") : ""));
};
export function NumInput({ label, value, onChange, suffix }: any) {
  const [txt, setTxt] = useState(value ? groupRaw(String(value)) : "");
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setTxt(value ? groupRaw(String(value)) : ""); }, [value]);
  return (
    <Field label={label}>
      <div className="relative">
        <input inputMode="decimal" dir="ltr" value={txt} placeholder="۰"
          onFocus={() => (focused.current = true)} onBlur={() => (focused.current = false)}
          onChange={e => { const raw = enDigits(e.target.value).replace(/[^\d.\-]/g, ""); setTxt(groupRaw(raw)); onChange(raw === "" || raw === "-" ? 0 : parseFloat(raw) || 0); }}
          className={cx(inputCls, "text-left font-bold tracking-wide", suffix && "pl-14")} />
        {suffix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-mute">{suffix}</span>}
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
        <input dir="ltr" inputMode="numeric" value={faDigits(txt)} placeholder="۱۴۰۵/۰۹/۱۳"
          onChange={e => { let raw = enDigits(e.target.value).replace(/[^\d]/g, "").slice(0, 8); let f = raw; if (raw.length > 4) f = raw.slice(0, 4) + "/" + raw.slice(4); if (raw.length > 6) f = raw.slice(0, 4) + "/" + raw.slice(4, 6) + "/" + raw.slice(6); setTxt(f); onChange(f); }}
          className={cx(inputCls, "text-left", txt && !jValid(txt) && "border-red/50 ring-2 ring-red/15")} />
        <Btn variant="soft" className="shrink-0 !px-3" onClick={() => { setTxt(jStr()); onChange(jStr()); }}>امروز</Btn>
      </div>
    </Field>
  );
}
export const Sel = ({ label, value, onChange, options, className = "" }: any) => (
  <Field label={label}><select value={value} onChange={e => onChange(e.target.value)} className={cx(inputCls, "cursor-pointer", className)}>{options.map((o: any) => <option key={o.v} value={o.v}>{o.l}</option>)}</select></Field>
);
export const Toggle = ({ checked, onChange, label }: any) => (
  <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-2.5 group">
    <span className={cx("w-11 h-6 rounded-full p-0.5 transition-colors duration-200", checked ? "bg-gradient-to-l from-brand to-gold" : "bg-line")}><span className={cx("block w-5 h-5 rounded-full bg-white shadow transition-transform duration-200", checked ? "-translate-x-5" : "translate-x-0")} /></span>
    {label && <span className="text-sm font-bold text-ink group-hover:text-brand transition-colors">{label}</span>}
  </button>
);
export const Chip = ({ active, onClick, children }: any) => (
  <button type="button" onClick={onClick} className={cx("px-3 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95", active ? "bg-brand text-white border-brand shadow-glow" : "bg-raise text-mute border-line hover:border-brand/40 hover:text-ink")}>{children}</button>
);
export const Badge = ({ children, tone = "gold" }: any) => {
  const t: any = { gold: "bg-gold/15 text-brand border-gold/30", green: "bg-green/10 text-green border-green/30", red: "bg-red/10 text-red border-red/30", blue: "bg-blue/10 text-blue border-blue/30", mag: "bg-mag/10 text-mag border-mag/30", mute: "bg-ink/5 text-mute border-line" };
  return <span className={cx("inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border", t[tone])}>{children}</span>;
};
export function Stat({ icon, label, value, sub, hue = "#F2B33D", locked, delay = 0 }: any) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-surface border border-line shadow-card p-5 animate-fadeUp hover:-translate-y-1 hover:shadow-glow transition-all duration-300 group" style={{ animationDelay: `${delay}ms` }}>
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, ${hue}, transparent)` }} />
      <div className="absolute -left-8 -top-8 w-28 h-28 rounded-full opacity-[.12] group-hover:opacity-25 transition-opacity blur-xl" style={{ background: hue }} />
      <div className="flex items-center justify-between mb-3"><span className="text-2xl">{locked ? "🔒" : icon}</span><span className="text-xs font-bold text-mute">{label}</span></div>
      {locked ? <div className="text-sm font-bold text-mute/70">دسترسی ندارید</div> : <><div className="text-2xl lg:text-[27px] font-black text-ink leading-tight" style={{ textShadow: `0 0 24px ${hue}30` }}>{value}</div>{sub && <div className="mt-1.5 text-[11px] font-bold text-mute">{sub}</div>}</>}
    </div>
  );
}
export const Card = ({ children, className = "", title, action, delay = 0 }: any) => (
  <section className={cx("rounded-2xl bg-surface border border-line shadow-card animate-fadeUp", className)} style={{ animationDelay: `${delay}ms` }}>
    {(title || action) && <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-line/70"><h3 className="font-black text-ink text-sm">{title}</h3>{action}</header>}
    <div className="p-5">{children}</div>
  </section>
);
export const PageHead = ({ icon, title, sub, children }: any) => (
  <div className="flex flex-wrap items-end justify-between gap-3 mb-6 animate-fadeUp">
    <div><h1 className="text-2xl lg:text-3xl font-black text-ink flex items-center gap-2.5"><span className="text-3xl">{icon}</span>{title}</h1>{sub && <p className="text-sm text-mute font-bold mt-1.5">{sub}</p>}</div>
    <div className="flex items-center gap-2 flex-wrap">{children}</div>
  </div>
);
export const SearchBox = ({ value, onChange, placeholder = "جستجو…" }: any) => (
  <div className="relative flex-1 min-w-[180px]"><span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm opacity-60">🔍</span><input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={cx(inputCls, "!pr-9")} /></div>
);
export const SortBtn = ({ label, k, sort, setSort }: any) => (
  <button type="button" onClick={() => setSort((s: any) => ({ k, dir: s.k === k && s.dir === "desc" ? "asc" : "desc" }))} className={cx("inline-flex items-center gap-1 text-xs font-black transition-colors", sort.k === k ? "text-brand" : "text-mute hover:text-ink")}>{label}<span className="text-[10px]">{sort.k === k ? (sort.dir === "desc" ? "⬇️" : "⬆️") : "↕"}</span></button>
);
export const Empty = ({ icon = "📦", title, sub, action }: any) => (
  <div className="text-center py-12 animate-pop"><div className="text-5xl mb-3">{icon}</div><div className="font-black text-ink">{title}</div>{sub && <div className="text-sm text-mute mt-1.5 font-bold">{sub}</div>}{action && <div className="mt-4 flex justify-center">{action}</div>}</div>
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
    <div className="fixed inset-0 z-[90] grid place-items-center p-4">
      <div className="absolute inset-0 bg-side/70 backdrop-blur-sm animate-pop" onClick={onClose} />
      <div className={cx("relative w-full rounded-2xl bg-surface border border-line shadow-card animate-pop max-h-[88vh] overflow-y-auto", wide ? "max-w-2xl" : "max-w-md")}>
        <header className="sticky top-0 bg-surface/95 backdrop-blur flex items-center justify-between px-5 py-4 border-b border-line z-10"><h3 className="font-black text-ink">{title}</h3><IconBtn onClick={onClose} title="بستن">✕</IconBtn></header>
        <div className="p-5">{children}</div>
      </div>
    </div>, document.body);
}
export function Drawer({ open, onClose, title, children }: any) {
  const m = useMounted();
  if (!m || !open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[85]">
      <div className="absolute inset-0 bg-side/60 backdrop-blur-sm animate-pop" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-full max-w-lg bg-surface border-r border-line shadow-card overflow-y-auto" style={{ animation: "fadeUp .3s cubic-bezier(.2,.7,.2,1) both" }}>
        <header className="sticky top-0 bg-surface/95 backdrop-blur flex items-center justify-between px-5 py-4 border-b border-line z-10 no-print"><h3 className="font-black text-ink">{title}</h3><IconBtn onClick={onClose} title="بستن">✕</IconBtn></header>
        <div className="p-5">{children}</div>
      </div>
    </div>, document.body);
}
