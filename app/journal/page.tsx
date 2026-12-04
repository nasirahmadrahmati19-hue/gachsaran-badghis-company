"use client";
import React, { useMemo, useState } from "react";
import { useApp } from "@/lib/store";
import { fa, money, sum, nid, jStr, jFa, jValid, CURRENCIES } from "@/lib/utils";
import { PageHead, Stat, Card, Btn, Input, NumInput, JDateInput, Sel, SearchBox, Chip, Empty, Modal, Badge, IconBtn } from "@/lib/ui";

const SOURCES: any = { customers: "👥 مشتریان", warehouse: "🌾 گدام", invoices: "🧾 فاکتور", shareholders: "🤝 سهام", expenses: "💸 مصارف", accounts: "📊 حسابات", manual: "✍️ دستی" };
const blank = () => ({ title: "", type: "in", amount: 0, currency: "AFN", dateJ: jStr(), note: "" });

export default function Journal() {
  const app = useApp();
  const { data, canEdit, user } = app;
  const [f, setF] = useState({ type: "all", source: "all", q: "", from: "", to: "" });
  const [form, setForm] = useState<any>(null);
  const [views, setViews] = useState<any[]>(() => { try { return JSON.parse(localStorage.getItem("jviews") || "[]"); } catch { return []; } });
  const [saveView, setSaveView] = useState(false);
  const [vName, setVName] = useState("");

  const rows = useMemo(() => data.journal.filter((j: any) => {
    if (f.type !== "all" && j.type !== f.type) return false;
    if (f.source !== "all" && j.source !== f.source) return false;
    if (f.q && !(j.title + j.note).includes(f.q.trim())) return false;
    if (f.from && jValid(f.from) && j.dateJ < f.from) return false;
    if (f.to && jValid(f.to) && j.dateJ > f.to) return false;
    return true;
  }), [data.journal, f]);

  const moneyRows = rows.filter((j: any) => j.kind !== "goods");
  const inA = sum(moneyRows.filter((j: any) => j.type === "in" && j.currency === "AFN"), (j: any) => j.amount);
  const outA = sum(moneyRows.filter((j: any) => j.type === "out" && j.currency === "AFN"), (j: any) => j.amount);
  const otherCur = CURRENCIES.filter(c => c !== "AFN" && moneyRows.some((j: any) => j.currency === c));

  const persistViews = (v: any[]) => { setViews(v); localStorage.setItem("jviews", JSON.stringify(v)); };
  const addManual = async () => {
    if (!form.title.trim() || !jValid(form.dateJ)) return app.toast("شرح و تاریخ معتبر لازم است", "err");
    const id = form.id || nid();
    if (await app.commit([{ t: form.id ? "up" : "set", c: "journal", id, d: { ...form, kind: "money", source: form.source || "manual", ts: form.ts || Date.now() } }], "✅ تراکنش ثبت شد")) setForm(null);
  };

  return (
    <div>
      <PageHead icon="📒" title="روزنامچه" sub="همه ورودی‌ها و خروجی‌های برنامه — خودکار و دستی">
        {canEdit && <Btn onClick={() => setForm(blank())}>➕ تراکنش دستی</Btn>}
      </PageHead>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <Stat icon="⬆️" label="مجموع واردات (فیلترشده)" value={money(inA)} hue="#2F9E44" />
        <Stat icon="⬇️" label="مجموع خارجات (فیلترشده)" value={money(outA)} hue="#E5484D" delay={70} />
        <Stat icon="🧮" label="مانده" value={money(inA - outA)} hue="#F2B33D" delay={140}
          sub={otherCur.map(c => `${c}: ${fa(sum(moneyRows.filter((j: any) => j.currency === c && j.type === "in"), (j: any) => j.amount) - sum(moneyRows.filter((j: any) => j.currency === c && j.type === "out"), (j: any) => j.amount))}`).join(" • ") || undefined} />
      </div>

      <Card delay={200}>
        <div className="space-y-3 mb-4">
          <div className="flex flex-wrap items-center gap-3">
            <SearchBox value={f.q} onChange={(v: string) => setF({ ...f, q: v })} placeholder="جستجوی شرح…" />
            <div className="flex gap-2">
              <Chip active={f.type === "all"} onClick={() => setF({ ...f, type: "all" })}>همه</Chip>
              <Chip active={f.type === "in"} onClick={() => setF({ ...f, type: "in" })}>⬆️ وارد</Chip>
              <Chip active={f.type === "out"} onClick={() => setF({ ...f, type: "out" })}>⬇️ خارج</Chip>
            </div>
            <select value={f.source} onChange={e => setF({ ...f, source: e.target.value })} className="rounded-xl bg-raise border border-line px-3 py-2 text-xs font-bold text-ink">
              <option value="all">همه بخش‌ها</option>
              {Object.entries(SOURCES).map(([v, l]: any) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-36"><JDateInput label="از تاریخ" value={f.from} onChange={(v: string) => setF({ ...f, from: v })} /></div>
            <div className="w-36"><JDateInput label="تا تاریخ" value={f.to} onChange={(v: string) => setF({ ...f, to: v })} /></div>
            <Btn variant="ghost" onClick={() => setF({ type: "all", source: "all", q: "", from: "", to: "" })}>پاک کردن فیلترها ✕</Btn>
            <Btn variant="soft" onClick={() => setSaveView(true)}>💾 ذخیره این نما</Btn>
          </div>
          {views.length > 0 && (
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-[11px] font-black text-mute">نماهای ذخیره‌شده:</span>
              {views.map((v: any, i: number) => (
                <span key={i} className="inline-flex items-center gap-1 rounded-full bg-blue/10 border border-blue/25 px-3 py-1 text-xs font-bold text-blue">
                  <button onClick={() => setF(v.f)}>{v.name}</button>
                  <button onClick={() => persistViews(views.filter((_: any, j: number) => j !== i))} className="opacity-60 hover:opacity-100">✕</button>
                </span>
              ))}
            </div>
          )}
        </div>

        {rows.length === 0 ? <Empty icon="📒" title="تراکنشی یافت نشد" /> : (
          <ul>
            {rows.map((j: any) => (
              <li key={j.id} className="row-line flex items-center gap-3 py-3 text-sm group">
                <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${j.type === "in" ? "bg-green/12" : "bg-red/12"}`}>{j.type === "in" ? "⬆️" : "⬇️"}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-ink truncate">{j.title}</div>
                  <div className="text-[10px] text-mute font-bold flex gap-2 flex-wrap">
                    <span>{jFa(j.dateJ)}</span><span>{SOURCES[j.source] || j.source}</span>{j.note && <span>📝 {j.note}</span>}
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div className={`font-black ${j.type === "in" ? "text-green" : "text-red"}`}>{j.kind === "goods" ? `${fa(j.bori)} بوجی` : money(j.amount, j.currency)}</div>
                </div>
                {canEdit && j.source === "manual" && (
                  <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                    <IconBtn title="ویرایش" onClick={() => setForm({ ...j })}>✏️</IconBtn>
                    <IconBtn title="حذف" onClick={() => app.commit([{ t: "del", c: "journal", id: j.id }], "🗑️ حذف شد")}>🗑️</IconBtn>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "✏️ ویرایش تراکنش" : "➕ تراکنش دستی"}>
        {form && <div className="space-y-3">
          <Input label="شرح *" value={form.title} onChange={(v: string) => setForm({ ...form, title: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Sel label="نوع" value={form.type} onChange={(v: string) => setForm({ ...form, type: v })} options={[{ v: "in", l: "⬆️ وارد" }, { v: "out", l: "⬇️ خارج" }]} />
            <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <NumInput label="مبلغ" value={form.amount} onChange={(v: number) => setForm({ ...form, amount: v })} suffix={form.currency} />
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={addManual} className="w-full">✅ ثبت</Btn>
        </div>}
      </Modal>

      <Modal open={saveView} onClose={() => setSaveView(false)} title="💾 ذخیره نمای فیلترها">
        <div className="space-y-3">
          <Input label="نام نما" value={vName} onChange={setVName} placeholder="مثلاً: مصارف این ماه" />
          <Btn className="w-full" onClick={() => { if (!vName.trim()) return; persistViews([...views, { name: vName, f }]); setVName(""); setSaveView(false); app.toast("💾 نما ذخیره شد"); }}>✅ ذخیره</Btn>
        </div>
      </Modal>
    </div>
  );
}
