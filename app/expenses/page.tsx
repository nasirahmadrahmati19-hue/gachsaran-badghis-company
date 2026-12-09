"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, sum, nid, jStr, jFa, jValid, jMonthKey, CURRENCIES, CHART } from "@/lib/utils";
import { PageHead, Stat, Card, Btn, Input, NumInput, JDateInput, Sel, SearchBox, Chip, Empty, Expander, Modal, ActionsMenu } from "@/lib/ui";

const CATS = ["کرایه", "معاش", "ترانسپورت", "متفرقه"];
const CAT_ICON: any = { "کرایه": "🏠", "معاش": "👷", "ترانسپورت": "🚚", "متفرقه": "📦" };
const blank = () => ({ title: "", category: "کرایه", amount: 0, currency: "AFN", dateJ: jStr(), note: "" });
export default function Expenses() {
  const app = useApp();
  const { data, canEdit } = app;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [monthOnly, setMonthOnly] = useState(false);
  const [form, setForm] = useState<any>(null);
  const [open, setOpen] = useState<string | null>(null);
  const mk = jMonthKey();
  const monthTotal = sum(data.expenses.filter((e: any) => e.dateJ?.startsWith(mk) && e.currency === "AFN"), (e: any) => e.amount);
  const allTotal = sum(data.expenses.filter((e: any) => e.currency === "AFN"), (e: any) => e.amount);
  const rows = useMemo(() => data.expenses.filter((e: any) => (cat === "all" || e.category === cat) && (!monthOnly || e.dateJ?.startsWith(mk)) && (e.title + e.note).includes(q.trim())), [data.expenses, q, cat, monthOnly, mk]);
  const byCat = CATS.map((c, i) => ({ c, v: sum(data.expenses.filter((e: any) => e.category === c && e.currency === "AFN"), (e: any) => e.amount), color: CHART[(i + 2) % CHART.length] }));
  const catMax = Math.max(1, ...byCat.map(x => x.v));

  const save = async () => {
    if (!form.title.trim() || !form.amount || !jValid(form.dateJ)) return app.toast("عنوان، مبلغ و تاریخ معتبر لازم است", "err");
    const id = form.id || nid(), jId = form.jId || nid();
    const ops: Op[] = [
      { t: form.id ? "up" : "set", c: "expenses", id, d: { ...form, jId, ts: form.ts || Date.now() } },
      { t: form.id ? "up" : "set", c: "journal", id: jId, d: { dateJ: form.dateJ, title: `${form.title} (${form.category})`, type: "out", amount: form.amount, currency: form.currency, source: "expenses", kind: "money", note: form.note, ts: form.ts || Date.now() } }
    ];
    if (await app.commit(ops, "💸 مصرف ثبت شد")) setForm(null);
  };
  const del = async (e: any) => {
    const ops: Op[] = [{ t: "del", c: "expenses", id: e.id }];
    if (e.jId) ops.push({ t: "del", c: "journal", id: e.jId });
    await app.commit(ops, "🗑️ مصرف حذف شد");
  };

  return (
    <div>
      <PageHead icon="💸" title="مصارف" sub="هر مصرف خودکار به‌عنوان خروجی در روزنامچه ثبت می‌شود">{canEdit && <Btn onClick={() => setForm(blank())}>➕ افزودن مصرف</Btn>}</PageHead>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <Stat icon="🗓️" label={`مصارف این ماه (${fa(mk)})`} value={money(monthTotal)} hue="#E5484D" />
        <Stat icon="💸" label="مجموع کل مصارف" value={money(allTotal)} hue="#D6409F" delay={70} />
        <Card className="col-span-2 lg:col-span-1" delay={140}>
          <div className="space-y-2">{byCat.map(x => (
            <div key={x.c} className="flex items-center gap-2 text-[11px] font-bold">
              <span className="w-14 text-mute">{CAT_ICON[x.c]} {x.c}</span>
              <div className="flex-1 h-2.5 rounded-full bg-line/60 overflow-hidden"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${(x.v / catMax) * 100}%`, background: x.color }} /></div>
              <span className="w-16 text-left text-ink">{fa(x.v)}</span>
            </div>))}</div>
        </Card>
      </div>
      <Card delay={220}>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <SearchBox value={q} onChange={setQ} placeholder="جستجوی مصرف…" />
          <Chip active={cat === "all"} onClick={() => setCat("all")}>همه</Chip>
          {CATS.map(c => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{CAT_ICON[c]} {c}</Chip>)}
          <Chip active={monthOnly} onClick={() => setMonthOnly(!monthOnly)}>🗓️ فقط این ماه</Chip>
        </div>
        {rows.length === 0 ? <Empty icon="💸" title="مصرفی یافت نشد" /> : (
          <ul>
            {rows.map((e: any) => (
              <li key={e.id} className="row-line">
                <div className="flex items-center gap-2">
                  <button onClick={() => setOpen(open === e.id ? null : e.id)} className="flex-1 flex items-center gap-3 py-3 text-sm min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-mag/10 grid place-items-center shrink-0">{CAT_ICON[e.category] || "📦"}</span>
                    <div className="flex-1 min-w-0 text-right"><div className="font-black text-ink truncate">{e.title}</div><div className="text-[10px] text-mute font-bold">{jFa(e.dateJ)} • {e.category}</div></div>
                    <span className="font-black text-red shrink-0">⬇️ {money(e.amount, e.currency)}</span>
                    <span className="text-mute text-xs">{open === e.id ? "▲" : "▼"}</span>
                  </button>
                  <ActionsMenu items={canEdit ? [
                    { icon: "✏️", label: "ویرایش", onClick: () => setForm({ ...e }) },
                    { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => del(e) }
                  ] : []} />
                </div>
                <Expander open={open === e.id}>
                  <div className="pb-4 pr-12 text-xs text-mute font-bold space-y-1">
                    <div>دسته: {e.category} • تاریخ: {jFa(e.dateJ)}</div>
                    <div>مبلغ: {money(e.amount, e.currency)}</div>
                    {e.note && <div>📝 {e.note}</div>}
                  </div>
                </Expander>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "✏️ ویرایش مصرف" : "➕ مصرف جدید"}>
        {form && <div className="space-y-3">
          <Input label="عنوان *" value={form.title} onChange={(v: string) => setForm({ ...form, title: v })} placeholder="مثلاً کرایه گدام" />
          <div className="grid grid-cols-2 gap-3">
            <Sel label="دسته‌بندی" value={form.category} onChange={(v: string) => setForm({ ...form, category: v })} options={CATS.map(c => ({ v: c, l: `${CAT_ICON[c]} ${c}` }))} />
            <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <NumInput label="مبلغ *" value={form.amount} onChange={(v: number) => setForm({ ...form, amount: v })} suffix={form.currency} />
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={save} className="w-full">✅ ثبت مصرف + روزنامچه</Btn>
        </div>}
      </Modal>
    </div>
  );
}
