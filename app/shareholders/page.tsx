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

  // محاسبه مصارف سرمایه
  const expenses = data.expenses.filter((e: any) => e.currency === "AFN");
  const totalExpenses = sum(expenses, (e: any) => e.amount);
  const remaining = total - totalExpenses;
  const byCat = Object.keys(CAT_ICON).map((c, i) => ({
    cat: c,
    amount: sum(expenses.filter((e: any) => e.category === c), (e: any) => e.amount),
    color: CHART[(i + 2) % CHART.length]
  })).filter(x => x.amount > 0);
  const catMax = Math.max(1, ...byCat.map(x => x.amount));

  return (
    <div>
      <PageHead icon="🤝" title="سهام‌داران" sub="سرمایه هر شریک و درصد سهم — با کشیدن، ترتیب را عوض کنید">{canEdit && <Btn onClick={() => setForm({ name: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" })}>➕ سهام‌دار جدید</Btn>}</PageHead>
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

      {/* مصرف سرمایه */}
      <Card title="💸 مصرف سرمایه — پول سهام‌داران کجا خرج شده؟" className="mt-4" delay={160}>
        {total === 0 && expenses.length === 0 ? (
          <Empty icon="💸" title="هنوز سرمایه یا مصرفی ثبت نشده" sub="ابتدا سهام‌دار ثبت کنید، سپس مصارف را در تب مصارف وارد کنید" />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-2xl bg-gradient-to-br from-gold/20 to-brand/10 border border-gold/30 p-4 text-center">
                <div className="text-xs font-black text-mute mb-1">مجموع سرمایه</div>
                <div className="text-xl lg:text-2xl font-black text-brand">{money(total)}</div>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-red/15 to-mag/10 border border-red/30 p-4 text-center">
                <div className="text-xs font-black text-mute mb-1">مجموع مصرف‌شده</div>
                <div className="text-xl lg:text-2xl font-black text-red">{money(totalExpenses)}</div>
                <div className="text-[10px] font-bold text-mute mt-1">{total > 0 ? pct((totalExpenses / total) * 100) : "۰٪"} از سرمایه</div>
              </div>
              <div className={`rounded-2xl border p-4 text-center ${remaining >= 0 ? "bg-gradient-to-br from-green/15 to-teal/10 border-green/30" : "bg-gradient-to-br from-red/20 to-red/10 border-red/40"}`}>
                <div className="text-xs font-black text-mute mb-1">مانده سرمایه</div>
                <div className={`text-xl lg:text-2xl font-black ${remaining >= 0 ? "text-green" : "text-red"}`}>{money(remaining)}</div>
                <div className="text-[10px] font-bold text-mute mt-1">{remaining >= 0 ? "سرمایه باقی‌مانده" : "⚠️ کسری بودجه"}</div>
              </div>
            </div>

            {byCat.length > 0 && (
              <div>
                <div className="text-xs font-black text-mute mb-3">تفکیک مصارف بر اساس دسته</div>
                <div className="space-y-2.5">
                  {byCat.map(x => (
                    <div key={x.cat} className="flex items-center gap-3">
                      <span className="w-24 text-sm font-black text-ink">{CAT_ICON[x.cat]} {x.cat}</span>
                      <div className="flex-1 h-8 rounded-lg bg-line/50 overflow-hidden relative">
                        <div className="h-full rounded-lg transition-all duration-700 flex items-center justify-end px-3" style={{ width: `${(x.amount / catMax) * 100}%`, background: x.color, minWidth: "40px" }}>
                          <span className="text-xs font-black text-white">{money(x.amount)}</span>
                        </div>
                      </div>
                      <span className="w-14 text-left text-xs font-bold text-mute">{totalExpenses > 0 ? pct((x.amount / totalExpenses) * 100) : "۰٪"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {expenses.length > 0 && (
              <div>
                <div className="text-xs font-black text-mute mb-3">جزئیات مصارف ({fa(expenses.length)} مورد)</div>
                <ul className="max-h-72 overflow-y-auto">
                  {[...expenses].sort((a: any, b: any) => b.ts - a.ts).map((e: any) => (
                    <li key={e.id} className="row-line flex items-center gap-3 py-2.5 text-sm">
                      <span className="w-8 h-8 rounded-lg bg-mag/10 grid place-items-center shrink-0">{CAT_ICON[e.category] || "📦"}</span>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-ink truncate">{e.title}</div>
                        <div className="text-[10px] text-mute font-bold">{jFa(e.dateJ)} • {e.category}</div>
                      </div>
                      <span className="font-black text-red shrink-0">⬇️ {money(e.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {expenses.length === 0 && total > 0 && (
              <div className="text-center py-6 rounded-xl border border-dashed border-line">
                <div className="text-4xl mb-2">💰</div>
                <div className="font-black text-ink">سرمایه هنوز مصرف نشده</div>
                <div className="text-xs text-mute font-bold mt-1">برای ثبت مصارف به تب «مصارف 💸» بروید</div>
              </div>
            )}
          </div>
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
    </div>
  );
}
