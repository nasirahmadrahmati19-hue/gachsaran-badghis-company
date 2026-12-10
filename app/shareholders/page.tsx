"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, pct, sum, nid, jStr, jFa, jValid, CURRENCIES, CHART } from "@/lib/utils";
import { PageHead, Card, Btn, Input, NumInput, JDateInput, Sel, Empty, Expander, Modal, Badge, ActionsMenu } from "@/lib/ui";

const CAT_ICON: any = { "کرایه": "🏠", "معاش": "👷", "ترانسپورت": "🚚", "متفرقه": "📦" };

export default function Shareholders() {
  const app = useApp();
  const { data, canEdit } = app;
  const [form, setForm] = useState<any>(null);
  const [withdrawForm, setWithdrawForm] = useState<any>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const rows = useMemo(() => [...data.shareholders].sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0) || b.amount - a.amount), [data.shareholders]);
  const total = sum(rows, (s: any) => s.amount);

  const save = async () => {
    if (!form.name.trim() || !form.amount || !jValid(form.dateJ)) return app.toast("نام، مبلغ و تاریخ معتبر لازم است", "err");
    const id = form.id || nid();
    const ops: Op[] = [{ t: form.id ? "up" : "set", c: "shareholders", id, d: { ...form, order: form.order ?? rows.length, ts: form.ts || Date.now() } }];
    if (!form.id) ops.push({ t: "set", c: "journal", id: nid(), d: { dateJ: form.dateJ, title: `سرمایه‌گذاری ${form.name}`, type: "in", amount: form.amount, currency: form.currency, source: "shareholders", kind: "money", note: "", ts: Date.now() } });
    if (await app.commit(ops, "🤝 ثبت شد")) setForm(null);
  };

  const saveWithdraw = async () => {
    if (!withdrawForm.title.trim() || !withdrawForm.amount || !jValid(withdrawForm.dateJ)) return app.toast("عنوان، مبلغ و تاریخ معتبر لازم است", "err");
    if (!withdrawForm.shareholder) return app.toast("سهام‌دار را انتخاب کنید", "err");
    const sh = rows.find((s: any) => s.id === withdrawForm.shareholder);
    const shName = sh?.name || "نامشخص";
    const id = nid(), jId = nid();
    const ops: Op[] = [
      { t: "set", c: "expenses", id, d: { title: withdrawForm.title, amount: withdrawForm.amount, currency: withdrawForm.currency, category: "برداشت سرمایه", shareholder: withdrawForm.shareholder, shareholderName: shName, dateJ: withdrawForm.dateJ, note: withdrawForm.note || "", jId, ts: Date.now() } },
      { t: "set", c: "journal", id: jId, d: { dateJ: withdrawForm.dateJ, title: `برداشت از حساب ${shName} — ${withdrawForm.title}`, type: "out", amount: withdrawForm.amount, currency: withdrawForm.currency, source: "shareholders", kind: "money", note: withdrawForm.note || "", ts: Date.now() } }
    ];
    if (await app.commit(ops, `💸 برداشت از حساب ${shName} ثبت شد`)) setWithdrawForm(null);
  };

  const onDrop = async (targetId: string) => {
    if (!dragId || dragId === targetId || !canEdit) return;
    const list = [...rows];
    const from = list.findIndex(r => r.id === dragId), to = list.findIndex(r => r.id === targetId);
    const [moved] = list.splice(from, 1); list.splice(to, 0, moved);
    await app.commit(list.map((r, i) => ({ t: "up", c: "shareholders", id: r.id, d: { order: i } } as Op)), "", { undo: false, silent: true });
    setDragId(null);
  };
  let acc = 0;
  const segs = rows.map((s: any, i: number) => {
    const frac = total ? s.amount / total : 0;
    const a0 = acc * 2 * Math.PI - Math.PI / 2; acc += frac;
    const a1 = acc * 2 * Math.PI - Math.PI / 2;
    const large = frac > 0.5 ? 1 : 0;
    const p = (a: number) => `${50 + 38 * Math.cos(a)},${50 + 38 * Math.sin(a)}`;
    return { d: `M50,50 L${p(a0)} A38,38 0 ${large} 1 ${p(a1)} Z`, color: CHART[i % CHART.length], s, frac };
  });

  const expenses = [...data.expenses].filter((e: any) => e.currency === "AFN").sort((a: any, b: any) => b.ts - a.ts);
  const totalExpenses = sum(expenses, (e: any) => e.amount);

  return (
    <div>
      <PageHead icon="🤝" title="سهام‌داران" sub="سرمایه هر شریک و درصد سهم — با کشیدن، ترتیب را عوض کنید">
        {canEdit && <><Btn variant="danger" onClick={() => setWithdrawForm({ title: "", amount: 0, currency: "AFN", shareholder: "", dateJ: jStr(), note: "" })}>💸 ثبت برداشت</Btn><Btn onClick={() => setForm({ name: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" })}>➕ سهام‌دار جدید</Btn></>}
      </PageHead>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="📊 ترکیب سرمایه">
          {rows.length === 0 ? <Empty icon="🤝" title="شریکی ثبت نشده" /> : (
            <div className="flex flex-col items-center gap-4">
              <svg viewBox="0 0 100 100" className="w-44 h-44">
                {segs.map((g, i) => <path key={i} d={g.d} fill={g.color} stroke="rgb(var(--surface))" strokeWidth="1.5" className="hover:opacity-80 transition-opacity"><title>{g.s.name}: {pct(g.frac * 100)}</title></path>)}
                <circle cx="50" cy="50" r="22" fill="rgb(var(--surface))" />
                <text x="50" y="47" textAnchor="middle" fill="rgb(var(--ink))" fontSize="7" fontWeight="900">{fa(total)}</text>
                <text x="50" y="57" textAnchor="middle" fill="rgb(var(--mute))" fontSize="4.5" fontWeight="700">مجموع AFN</text>
              </svg>
              <ul className="w-full space-y-1.5">{segs.map((g, i) => <li key={i} className="flex items-center gap-2 text-xs font-bold"><span className="w-3 h-3 rounded-full" style={{ background: g.color }} /><span className="flex-1 text-ink">{g.s.name}</span><span className="text-mute">{pct(g.frac * 100)}</span></li>)}</ul>
            </div>
          )}
        </Card>
        <Card title={`🤝 سهام‌داران — مجموع ${money(total)}`} className="lg:col-span-2" delay={80}>
          {rows.length === 0 ? <Empty icon="🤝" title="هنوز شریکی نیست" action={canEdit && <Btn onClick={() => setForm({ name: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" })}>➕ ثبت اولین شریک</Btn>} /> : (
            <ul>
              {rows.map((s: any, i: number) => (
                <li key={s.id} className="row-line" draggable={canEdit} onDragStart={() => setDragId(s.id)} onDragOver={e => e.preventDefault()} onDrop={() => onDrop(s.id)}>
                  <div className="flex items-center gap-3 py-3 text-sm">
                    <span className="text-mute text-xs cursor-grab">⠿</span>
                    <span className="w-9 h-9 rounded-xl grid place-items-center font-black text-white shrink-0" style={{ background: CHART[i % CHART.length] }}>{s.name?.[0]}</span>
                    <button onClick={() => setOpen(open === s.id ? null : s.id)} className="flex-1 min-w-0 text-right"><div className="font-black text-ink">{s.name}</div><div className="text-[10px] text-mute font-bold">{jFa(s.dateJ)}</div></button>
                    <div className="text-left shrink-0"><div className="font-black text-ink">{money(s.amount, s.currency)}</div><Badge tone="gold">{pct(total ? (s.amount / total) * 100 : 0)}</Badge></div>
                    <span className="text-mute text-xs">{open === s.id ? "▲" : "▼"}</span>
                    <ActionsMenu items={canEdit ? [
                      { icon: "✏️", label: "ویرایش", onClick: () => setForm({ ...s }) },
                      { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => app.commit([{ t: "del", c: "shareholders", id: s.id }], "🗑️ حذف شد") }
                    ] : []} />
                  </div>
                  <Expander open={open === s.id}>
                    <div className="pb-4 pr-12 text-xs text-mute font-bold space-y-1">
                      <div>سرمایه: {money(s.amount, s.currency)} • سهم: {pct(total ? (s.amount / total) * 100 : 0)}</div>
                      <div>تاریخ: {jFa(s.dateJ)}</div>
                      {s.note && <div>📝 {s.note}</div>}
                    </div>
                  </Expander>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title={`💸 فهرست مصارف سرمایه — مجموع مصرف‌شده: ${money(totalExpenses)} / ${money(total)} سرمایه`} className="mt-4" delay={160}>
        {expenses.length === 0 ? (
          <Empty icon="💸" title="هنوز مصرفی ثبت نشده" sub="از دکمهٔ «ثبت برداشت» استفاده کنید" />
        ) : (
          <ul>
            {expenses.map((e: any) => {
              const fromTotal = total > 0 ? (e.amount / total) * 100 : 0;
              return (
                <li key={e.id} className="row-line flex items-center gap-3 py-3 text-sm">
                  <span className="w-9 h-9 rounded-xl bg-mag/10 grid place-items-center shrink-0">{e.category === "برداشت سرمایه" ? "💸" : (CAT_ICON[e.category] || "📦")}</span>
                  <div className="flex-1 min-w-0 text-right">
                    <div className="font-black text-ink truncate">{e.title}</div>
                    <div className="text-[10px] text-mute font-bold">
                      {e.shareholderName ? `از حساب ${e.shareholderName} • ` : ""}{e.category} • {jFa(e.dateJ)}
                    </div>
                  </div>
                  <div className="text-left shrink-0">
                    <div className="font-black text-red">⬇️ {money(e.amount)}</div>
                    <div className="text-[10px] font-bold text-mute">{total > 0 ? pct(fromTotal) : ""} از سرمایه</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "✏️ ویرایش سهام‌دار" : "➕ سهام‌دار جدید"}>
        {form && <div className="space-y-3">
          <Input label="نام *" value={form.name} onChange={(v: string) => setForm({ ...form, name: v })} />
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="مبلغ سرمایه *" value={form.amount} onChange={(v: number) => setForm({ ...form, amount: v })} suffix={form.currency} />
            <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={save} className="w-full">✅ ثبت</Btn>
        </div>}
      </Modal>

      <Modal open={!!withdrawForm} onClose={() => setWithdrawForm(null)} title="💸 ثبت برداشت از سرمایه">
        {withdrawForm && <div className="space-y-3">
          <Input label="بابت چه چیزی؟ *" value={withdrawForm.title} onChange={(v: string) => setWithdrawForm({ ...withdrawForm, title: v })} placeholder="مثلاً: خرید مواد اولیه" />
          <Sel label="از حساب کدام سهام‌دار؟ *" value={withdrawForm.shareholder} onChange={(v: string) => setWithdrawForm({ ...withdrawForm, shareholder: v })} options={[{ v: "", l: "— انتخاب کنید —" }, ...rows.map((s: any) => ({ v: s.id, l: s.name }))]} />
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="مبلغ *" value={withdrawForm.amount} onChange={(v: number) => setWithdrawForm({ ...withdrawForm, amount: v })} suffix={withdrawForm.currency} />
            <Sel label="ارز" value={withdrawForm.currency} onChange={(v: string) => setWithdrawForm({ ...withdrawForm, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <JDateInput label="تاریخ" value={withdrawForm.dateJ} onChange={(v: string) => setWithdrawForm({ ...withdrawForm, dateJ: v })} />
          <Input label="یادداشت" value={withdrawForm.note} onChange={(v: string) => setWithdrawForm({ ...withdrawForm, note: v })} placeholder="اختیاری" />
          {total > 0 && withdrawForm.amount > 0 && (
            <div className={`rounded-xl px-4 py-3 text-sm font-bold ${withdrawForm.amount > total ? "bg-red/10 text-red border border-red/30" : "bg-green/10 text-green border border-green/30"}`}>
              {withdrawForm.amount > total
                ? `⚠️ مبلغ برداشت بیشتر از کل سرمایه (${money(total)}) است`
                : `مانده پس از برداشت: ${money(total - withdrawForm.amount)}`}
            </div>
          )}
          <Btn onClick={saveWithdraw} className="w-full" variant="danger">✅ ثبت برداشت</Btn>
        </div>}
      </Modal>
    </div>
  );
}
