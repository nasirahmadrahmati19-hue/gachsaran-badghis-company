"use client";
import React, { useMemo, useState } from "react";
import { useApp } from "@/lib/store";
import { fa, money, sum, nid, jStr, jFa, jValid, CURRENCIES } from "@/lib/utils";
import { PageHead, Card, Btn, Input, NumInput, JDateInput, Sel, SearchBox, Chip, Empty, Modal, ActionsMenu, Expander } from "@/lib/ui";

const SOURCES: any = { customers: "👥 مشتریان", warehouse: "📦 گدام", invoices: "🧾 فاکتور", shareholders: "🤝 سهام", expenses: "💸 مصارف", accounts: "📊 حسابات", manual: "✍️ دستی" };
const blank = () => ({ title: "", type: "in", amount: 0, currency: "AFN", dateJ: jStr(), note: "" });
export default function Journal() {
  const app = useApp();
  const { data, canEdit } = app;
  const [f, setF] = useState({ type: "all", source: "all", q: "", from: "", to: "" });
  const [form, setForm] = useState<any>(null);
  const [showFilter, setShowFilter] = useState(false);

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

  const addManual = async () => {
    if (!form.title.trim() || !jValid(form.dateJ)) return app.toast("شرح و تاریخ لازم است", "err");
    const id = form.id || nid();
    if (await app.commit([{ t: form.id ? "up" : "set", c: "journal", id, d: { ...form, kind: "money", source: form.source || "manual", ts: form.ts || Date.now() } }], "✅ ثبت شد")) setForm(null);
  };

  return (
    <div>
      <PageHead icon="📒" title="روزنامچه" sub="همه تراکنش‌ها">
        {canEdit && <Btn onClick={() => setForm(blank())}>➕ تراکنش دستی</Btn>}
      </PageHead>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="rounded-2xl bg-green/10 p-4"><div className="text-[11px] text-green font-bold mb-1.5">↑ وارد</div><div className="text-[17px] font-black text-green leading-tight">{fa(inA)}</div></div>
        <div className="rounded-2xl bg-red/10 p-4"><div className="text-[11px] text-red font-bold mb-1.5">↓ خارج</div><div className="text-[17px] font-black text-red leading-tight">{fa(outA)}</div></div>
        <div className="rounded-2xl bg-brand/10 p-4"><div className="text-[11px] text-brand font-bold mb-1.5">مانده</div><div className="text-[17px] font-black text-brand leading-tight">{fa(inA - outA)}</div></div>
      </div>

      <Card delay={100}>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <SearchBox value={f.q} onChange={(v: string) => setF({ ...f, q: v })} placeholder="جستجوی شرح…" />
          <Chip active={f.type === "all"} onClick={() => setF({ ...f, type: "all" })}>همه</Chip>
          <Chip active={f.type === "in"} onClick={() => setF({ ...f, type: "in" })}>↑ وارد</Chip>
          <Chip active={f.type === "out"} onClick={() => setF({ ...f, type: "out" })}>↓ خارج</Chip>
          <button onClick={() => setShowFilter(!showFilter)} className="px-3.5 py-2 rounded-xl text-[13px] font-bold text-brand hover:bg-brand/10">{showFilter ? "▲" : "▼"} فیلتر</button>
        </div>
        <Expander open={showFilter}>
          <div className="grid sm:grid-cols-3 gap-3 pb-4 pt-1">
            <Sel label="بخش" value={f.source} onChange={(v: string) => setF({ ...f, source: v })} options={[{ v: "all", l: "همه بخش‌ها" }, ...Object.entries(SOURCES).map(([v, l]: any) => ({ v, l }))]} />
            <JDateInput label="از تاریخ" value={f.from} onChange={(v: string) => setF({ ...f, from: v })} />
            <JDateInput label="تا تاریخ" value={f.to} onChange={(v: string) => setF({ ...f, to: v })} />
          </div>
        </Expander>
        {rows.length === 0 ? <Empty icon="📒" title="تراکنشی یافت نشد" /> : (
          <ul>
            {rows.map((j: any) => (
              <li key={j.id} className="row-line flex items-center gap-2">
                <span className={`w-9 h-9 rounded-xl grid place-items-center text-[13px] shrink-0 ${j.type === "in" ? "bg-green/10 text-green" : "bg-red/10 text-red"}`}>{j.type === "in" ? "↑" : "↓"}</span>
                <div className="flex-1 min-w-0 py-3.5">
                  <div className="font-bold text-ink text-[13px] truncate">{j.title}</div>
                  <div className="text-[10px] text-mute">{jFa(j.dateJ)} • {SOURCES[j.source] || j.source}</div>
                </div>
                <span className={`font-black text-[13px] shrink-0 ${j.type === "in" ? "text-green" : "text-red"}`}>{j.kind === "goods" ? `${fa(j.bori)} بوجی` : fa(j.amount)}</span>
                <ActionsMenu items={canEdit && j.source === "manual" ? [
                  { icon: "✏️", label: "ویرایش", onClick: () => setForm({ ...j }) },
                  { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => app.commit([{ t: "del", c: "journal", id: j.id }], "حذف شد") }
                ] : []} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "ویرایش تراکنش" : "تراکنش دستی"}>
        {form && <div className="space-y-4">
          <Input label="شرح *" value={form.title} onChange={(v: string) => setForm({ ...form, title: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Sel label="نوع" value={form.type} onChange={(v: string) => setForm({ ...form, type: v })} options={[{ v: "in", l: "↑ وارد" }, { v: "out", l: "↓ خارج" }]} />
            <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <NumInput label="مبلغ" value={form.amount} onChange={(v: number) => setForm({ ...form, amount: v })} suffix={form.currency} />
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={addManual} className="w-full" size="lg">✅ ثبت</Btn>
        </div>}
      </Modal>
    </div>
  );
}
