"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, sum, nid, jStr, jFa, jValid, jMonthKey, CURRENCIES } from "@/lib/utils";
import { PageHead, Card, Btn, Input, NumInput, JDateInput, Sel, SearchBox, Chip, Empty, Modal, ActionsMenu } from "@/lib/ui";

const CATS = ["کرایه", "معاش", "ترانسپورت", "متفرقه"];
const CAT_ICON: any = { "کرایه": "🏠", "معاش": "👷", "ترانسپورت": "🚚", "متفرقه": "📦" };
const blank = () => ({ title: "", category: "کرایه", amount: 0, currency: "AFN", dateJ: jStr(), note: "" });
export default function Expenses() {
  const app = useApp();
  const { data, canEdit } = app;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [form, setForm] = useState<any>(null);
  const mk = jMonthKey();
  const monthTotal = sum(data.expenses.filter((e: any) => e.dateJ?.startsWith(mk) && e.currency === "AFN"), (e: any) => e.amount);
  const allTotal = sum(data.expenses.filter((e: any) => e.currency === "AFN"), (e: any) => e.amount);
  const rows = useMemo(() => data.expenses.filter((e: any) => (cat === "all" || e.category === cat) && (e.title + e.note).includes(q.trim())), [data.expenses, q, cat]);

  const save = async () => {
    if (!form.title.trim() || !form.amount || !jValid(form.dateJ)) return app.toast("عنوان، مبلغ و تاریخ لازم است", "err");
    const id = form.id || nid(), jId = form.jId || nid();
    const ops: Op[] = [
      { t: form.id ? "up" : "set", c: "expenses", id, d: { ...form, jId, ts: form.ts || Date.now() } },
      { t: form.id ? "up" : "set", c: "journal", id: jId, d: { dateJ: form.dateJ, title: `${form.title} (${form.category})`, type: "out", amount: form.amount, currency: form.currency, source: "expenses", kind: "money", note: form.note, ts: form.ts || Date.now() } }
    ];
    if (await app.commit(ops, "💸 ثبت شد")) setForm(null);
  };
  const del = async (e: any) => {
    const ops: Op[] = [{ t: "del", c: "expenses", id: e.id }];
    if (e.jId) ops.push({ t: "del", c: "journal", id: e.jId });
    await app.commit(ops, "حذف شد");
  };

  return (
    <div>
      <PageHead icon="💸" title="مصارف" sub="هر مصرف در روزنامچه ثبت می‌شود">
        {canEdit && <Btn onClick={() => setForm(blank())}>➕ مصرف جدید</Btn>}
      </PageHead>

      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="rounded-2xl bg-red/10 p-4"><div className="text-[11px] text-red font-bold mb-1.5">این ماه</div><div className="text-[19px] font-black text-red leading-tight">{money(monthTotal)}</div></div>
        <div className="rounded-2xl bg-surface border border-line p-4"><div className="text-[11px] text-mute font-bold mb-1.5">مجموع کل</div><div className="text-[19px] font-black text-ink leading-tight">{money(allTotal)}</div></div>
      </div>

      <Card delay={100}>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <SearchBox value={q} onChange={setQ} placeholder="جستجو…" />
          <Chip active={cat === "all"} onClick={() => setCat("all")}>همه</Chip>
          {CATS.map(c => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{CAT_ICON[c]} {c}</Chip>)}
        </div>
        {rows.length === 0 ? <Empty icon="💸" title="مصرفی نیست" /> : (
          <ul>
            {rows.map((e: any) => (
              <li key={e.id} className="row-line flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-mag/10 grid place-items-center text-sm shrink-0">{CAT_ICON[e.category] || "📦"}</span>
                <div className="flex-1 min-w-0 py-3.5">
                  <div className="font-bold text-ink text-[14px] truncate">{e.title}</div>
                  <div className="text-[11px] text-mute">{e.category} • {jFa(e.dateJ)}</div>
                </div>
                <span className="font-black text-red text-[13px] shrink-0">{money(e.amount, e.currency)}</span>
                <ActionsMenu items={canEdit ? [
                  { icon: "✏️", label: "ویرایش", onClick: () => setForm({ ...e }) },
                  { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => del(e) }
                ] : []} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "ویرایش مصرف" : "مصرف جدید"}>
        {form && <div className="space-y-4">
          <Input label="عنوان *" value={form.title} onChange={(v: string) => setForm({ ...form, title: v })} placeholder="مثلاً کرایه گدام" />
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="مبلغ *" value={form.amount} onChange={(v: number) => setForm({ ...form, amount: v })} suffix={form.currency} />
            <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <Sel label="دسته" value={form.category} onChange={(v: string) => setForm({ ...form, category: v })} options={CATS.map(c => ({ v: c, l: `${CAT_ICON[c]} ${c}` }))} />
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={save} className="w-full" size="lg">✅ ثبت</Btn>
        </div>}
      </Modal>
    </div>
  );
}
