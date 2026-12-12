"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, pct, sum, nid, jStr, jFa, jValid, CURRENCIES, CHART } from "@/lib/utils";
import { PageHead, Card, Btn, Input, NumInput, JDateInput, Sel, Empty, Expander, Modal, Badge, ActionsMenu } from "@/lib/ui";

export default function Shareholders() {
  const app = useApp();
  const { data, canEdit } = app;
  const [form, setForm] = useState<any>(null);
  const [wd, setWd] = useState<any>(null);
  const [open, setOpen] = useState<string | null>(null);
  const rows = useMemo(() => [...data.shareholders].sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0) || b.amount - a.amount), [data.shareholders]);
  const total = sum(rows, (s: any) => s.amount);
  const expenses = [...data.expenses].filter((e: any) => e.currency === "AFN").sort((a: any, b: any) => b.ts - a.ts);
  const totalExp = sum(expenses, (e: any) => e.amount);

  const save = async () => {
    if (!form.name.trim() || !form.amount || !jValid(form.dateJ)) return app.toast("نام، مبلغ و تاریخ لازم است", "err");
    const id = form.id || nid();
    const ops: Op[] = [{ t: form.id ? "up" : "set", c: "shareholders", id, d: { ...form, order: form.order ?? rows.length, ts: form.ts || Date.now() } }];
    if (!form.id) ops.push({ t: "set", c: "journal", id: nid(), d: { dateJ: form.dateJ, title: `سرمایه‌گذاری ${form.name}`, type: "in", amount: form.amount, currency: form.currency, source: "shareholders", kind: "money", note: "", ts: Date.now() } });
    if (await app.commit(ops, "🤝 ثبت شد")) setForm(null);
  };
  const saveWd = async () => {
    if (!wd.title.trim() || !wd.amount || !jValid(wd.dateJ)) return app.toast("عنوان، مبلغ و تاریخ لازم است", "err");
    if (!wd.shareholder) return app.toast("سهام‌دار را انتخاب کنید", "err");
    const sh = rows.find((s: any) => s.id === wd.shareholder);
    const name = sh?.name || "";
    const id = nid(), jId = nid();
    const ops: Op[] = [
      { t: "set", c: "expenses", id, d: { title: wd.title, amount: wd.amount, currency: wd.currency, category: "برداشت سرمایه", shareholder: wd.shareholder, shareholderName: name, dateJ: wd.dateJ, note: wd.note || "", jId, ts: Date.now() } },
      { t: "set", c: "journal", id: jId, d: { dateJ: wd.dateJ, title: `برداشت از حساب ${name} — ${wd.title}`, type: "out", amount: wd.amount, currency: wd.currency, source: "shareholders", kind: "money", note: wd.note || "", ts: Date.now() } }
    ];
    if (await app.commit(ops, `💸 برداشت از ${name} ثبت شد`)) setWd(null);
  };

  return (
    <div>
      <PageHead icon="🤝" title="سهام‌داران" sub="سرمایه و برداشت‌ها">
        {canEdit && <>
          <Btn variant="danger" onClick={() => setWd({ title: "", amount: 0, currency: "AFN", shareholder: "", dateJ: jStr(), note: "" })}>💸 برداشت</Btn>
          <Btn onClick={() => setForm({ name: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" })}>➕ سهام‌دار</Btn>
        </>}
      </PageHead>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="rounded-2xl bg-brand text-white p-4"><div className="text-[11px] opacity-80 font-bold mb-1.5">سرمایه</div><div className="text-[18px] font-black leading-tight">{fa(total)}</div></div>
        <div className="rounded-2xl bg-red/10 p-4"><div className="text-[11px] text-red font-bold mb-1.5">مصرف‌شده</div><div className="text-[18px] font-black text-red leading-tight">{fa(totalExp)}</div></div>
        <div className="rounded-2xl bg-green/10 p-4"><div className="text-[11px] text-green font-bold mb-1.5">مانده</div><div className="text-[18px] font-black text-green leading-tight">{fa(total - totalExp)}</div></div>
      </div>

      <Card title="سهام‌داران" delay={100}>
        {rows.length === 0 ? <Empty icon="🤝" title="شریکی ثبت نشده" action={canEdit && <Btn onClick={() => setForm({ name: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" })}>➕ ثبت شریک</Btn>} /> : (
          <ul>
            {rows.map((s: any, i: number) => (
              <li key={s.id} className="row-line">
                <div className="flex items-center gap-2">
                  <button onClick={() => setOpen(open === s.id ? null : s.id)} className="flex-1 flex items-center gap-3 py-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl grid place-items-center font-black text-white text-sm shrink-0" style={{ background: CHART[i % CHART.length] }}>{s.name?.[0]}</span>
                    <div className="flex-1 min-w-0 text-right"><div className="font-bold text-ink text-[14px] truncate">{s.name}</div><div className="text-[11px] text-mute">{jFa(s.dateJ)}</div></div>
                    <div className="text-left shrink-0"><div className="font-black text-ink text-[13px]">{money(s.amount, s.currency)}</div><Badge tone="gold">{pct(total ? (s.amount / total) * 100 : 0)}</Badge></div>
                    <span className="text-mute text-[10px]">{open === s.id ? "▲" : "▼"}</span>
                  </button>
                  <ActionsMenu items={canEdit ? [
                    { icon: "💸", label: "برداشت از این حساب", onClick: () => setWd({ title: "", amount: 0, currency: "AFN", shareholder: s.id, dateJ: jStr(), note: "" }) },
                    { icon: "✏️", label: "ویرایش", onClick: () => setForm({ ...s }) },
                    { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => app.commit([{ t: "del", c: "shareholders", id: s.id }], "حذف شد") }
                  ] : []} />
                </div>
                <Expander open={open === s.id}>
                  <div className="pb-4 pr-13 text-[12px] text-mute space-y-1">
                    <div>سرمایه: {money(s.amount, s.currency)}</div>
                    <div>سهم: {pct(total ? (s.amount / total) * 100 : 0)}</div>
                    {s.note && <div>📝 {s.note}</div>}
                  </div>
                </Expander>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="فهرست برداشت‌ها و مصارف" className="mt-4" delay={150}>
        {expenses.length === 0 ? <Empty icon="💸" title="برداشتی ثبت نشده" sub="از دکمهٔ برداشت استفاده کنید" /> : (
          <ul>
            {expenses.map((e: any) => (
              <li key={e.id} className="row-line flex items-center gap-3 py-3.5">
                <span className="w-9 h-9 rounded-xl bg-red/10 grid place-items-center text-sm shrink-0">{e.shareholderName ? "💸" : "📦"}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-ink text-[13px] truncate">{e.title}</div>
                  <div className="text-[11px] text-mute truncate">{e.shareholderName ? `از حساب ${e.shareholderName}` : e.category} • {jFa(e.dateJ)}</div>
                </div>
                <span className="font-black text-red text-[13px] shrink-0">{money(e.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "ویرایش سهام‌دار" : "سهام‌دار جدید"}>
        {form && <div className="space-y-4">
          <Input label="نام *" value={form.name} onChange={(v: string) => setForm({ ...form, name: v })} />
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="سرمایه *" value={form.amount} onChange={(v: number) => setForm({ ...form, amount: v })} suffix={form.currency} />
            <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={save} className="w-full" size="lg">✅ ثبت</Btn>
        </div>}
      </Modal>

      <Modal open={!!wd} onClose={() => setWd(null)} title="💸 برداشت از حساب سهام‌دار">
        {wd && <div className="space-y-4">
          <Sel label="از حساب کدام سهام‌دار؟ *" value={wd.shareholder} onChange={(v: string) => setWd({ ...wd, shareholder: v })} options={[{ v: "", l: "— انتخاب کنید —" }, ...rows.map((s: any) => ({ v: s.id, l: s.name }))]} />
          <Input label="بابت چه چیزی؟ *" value={wd.title} onChange={(v: string) => setWd({ ...wd, title: v })} placeholder="مثلاً خرید مواد" />
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="مبلغ *" value={wd.amount} onChange={(v: number) => setWd({ ...wd, amount: v })} suffix={wd.currency} />
            <Sel label="ارز" value={wd.currency} onChange={(v: string) => setWd({ ...wd, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <JDateInput label="تاریخ" value={wd.dateJ} onChange={(v: string) => setWd({ ...wd, dateJ: v })} />
          <Input label="یادداشت" value={wd.note} onChange={(v: string) => setWd({ ...wd, note: v })} />
          <Btn onClick={saveWd} className="w-full" size="lg" variant="danger">✅ ثبت برداشت</Btn>
        </div>}
      </Modal>
    </div>
  );
}
