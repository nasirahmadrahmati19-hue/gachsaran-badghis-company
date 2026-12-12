"use client";
import React, { useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, sum, jStr, jFa, jAddDays, weekdayOf, nid, CURRENCIES } from "@/lib/utils";
import { PageHead, Card, Btn, Input, NumInput, JDateInput, Sel, Empty, Expander, Badge, ActionsMenu } from "@/lib/ui";

export default function Accounts() {
  const app = useApp();
  const { data, tabs, canEdit } = app;
  const has = (t: string) => tabs.includes(t);
  const [openLoan, setOpenLoan] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState<any>({ party: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" });

  const stock = sum(data.warehouse, (m: any) => m.kind === "in" ? m.bori : -m.bori);
  const cashIn = sum(data.journal.filter((j: any) => j.kind !== "goods" && j.type === "in" && j.currency === "AFN"), (j: any) => j.amount);
  const cashOut = sum(data.journal.filter((j: any) => j.kind !== "goods" && j.type === "out" && j.currency === "AFN"), (j: any) => j.amount);
  const receivable = sum(data.customers, (c: any) => c.debt);
  const payable = sum(data.loans, (l: any) => (l.amount || 0) - (l.paid || 0));
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = jStr(jAddDays(i - 6));
    const rows = data.journal.filter((j: any) => j.dateJ === d && j.kind !== "goods" && j.currency === "AFN");
    return { label: weekdayOf(i - 6), in: sum(rows.filter((r: any) => r.type === "in"), (r: any) => r.amount), out: sum(rows.filter((r: any) => r.type === "out"), (r: any) => r.amount) };
  });
  const max = Math.max(1, ...days.map(d => Math.max(d.in, d.out)));
  const recent = data.journal.slice(0, 5);

  const addLoan = async () => {
    if (!f.party.trim() || !f.amount) return app.toast("نام و مبلغ لازم است", "err");
    const ops: Op[] = [
      { t: "set", c: "loans", id: nid(), d: { ...f, paid: 0, ts: Date.now() } },
      { t: "set", c: "journal", id: nid(), d: { dateJ: f.dateJ, title: `قرض از ${f.party}`, type: "in", amount: f.amount, currency: f.currency, source: "accounts", kind: "money", note: f.note, ts: Date.now() } }
    ];
    if (await app.commit(ops, "✅ ثبت شد")) { setShowForm(false); setF({ party: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" }); }
  };
  const repay = async (l: any, x: number) => {
    if (!x) return;
    await app.commit([
      { t: "up", c: "loans", id: l.id, d: { paid: (l.paid || 0) + x } },
      { t: "set", c: "journal", id: nid(), d: { dateJ: jStr(), title: `بازپرداخت قرض ${l.party}`, type: "out", amount: x, currency: l.currency, source: "accounts", kind: "money", note: "", ts: Date.now() } }
    ], "✅ ثبت شد");
  };

  const kpis = [
    { icon: "📦", label: "موجودی گدام", value: `${fa(stock)} بوجی`, show: has("warehouse") },
    { icon: "💰", label: "پول نقد", value: money(cashIn - cashOut), show: has("journal") },
    { icon: "📈", label: "طلب ما", value: money(receivable), show: has("customers") },
    { icon: "📉", label: "قرض ما", value: money(payable), show: has("accounts") }
  ].filter(k => k.show);

  return (
    <div>
      <PageHead icon="📊" title="حسابات" sub={jFa(jStr())}>
        {canEdit && has("accounts") && <Btn onClick={() => setShowForm(!showForm)}>{showForm ? "بستن" : "➕ ثبت قرض"}</Btn>}
      </PageHead>

      {app.isOwner && app.demoCount > 0 && (
        <div className="mb-5 rounded-2xl bg-amber/10 px-5 py-4 flex flex-wrap items-center gap-3">
          <span className="text-[13px] font-bold text-ink flex-1">{fa(app.demoCount)} رکورد نمونه باقی مانده</span>
          <Btn variant="danger" size="sm" onClick={app.wipeDemo}>پاک کردن</Btn>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {kpis.map((k, i) => (
          <div key={i} className="rounded-2xl bg-surface border border-line p-4 animate-fadeUp" style={{ animationDelay: `${i * 50}ms` }}>
            <div className="text-[12px] text-mute font-bold mb-2">{k.icon} {k.label}</div>
            <div className="text-[20px] lg:text-[22px] font-black text-ink leading-tight">{k.value}</div>
          </div>
        ))}
      </div>

      {showForm && (
        <Card title="ثبت قرض جدید" className="mb-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="از چه کسی؟" value={f.party} onChange={(v: string) => setF({ ...f, party: v })} placeholder="نام طرف" />
            <NumInput label="مبلغ" value={f.amount} onChange={(v: number) => setF({ ...f, amount: v })} suffix={f.currency} />
            <Sel label="ارز" value={f.currency} onChange={(v: string) => setF({ ...f, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
            <JDateInput label="تاریخ" value={f.dateJ} onChange={(v: string) => setF({ ...f, dateJ: v })} />
          </div>
          <div className="flex gap-2 mt-4"><Btn onClick={addLoan}>✅ ثبت</Btn><Btn variant="ghost" onClick={() => setShowForm(false)}>انصراف</Btn></div>
        </Card>
      )}

      <div className="grid lg:grid-cols-5 gap-4">
        {has("journal") && (
          <Card title="جریان پول ۷ روز" className="lg:col-span-3" delay={100}>
            <div className="flex items-end justify-between gap-2 h-40">
              {days.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full flex items-end justify-center gap-1 h-28">
                    <div title={`وارد: ${fa(d.in)}`} className="w-3 rounded-t bg-green/70" style={{ height: `${(d.in / max) * 100}%`, minHeight: d.in ? 3 : 0 }} />
                    <div title={`خارج: ${fa(d.out)}`} className="w-3 rounded-t bg-red/70" style={{ height: `${(d.out / max) * 100}%`, minHeight: d.out ? 3 : 0 }} />
                  </div>
                  <span className="text-[10px] text-mute font-bold">{d.label}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-4 mt-3 text-[11px] font-bold"><span className="text-green">● وارد</span><span className="text-red">● خارج</span></div>
          </Card>
        )}
        {has("journal") && (
          <Card title="آخرین تراکنش‌ها" className="lg:col-span-2" delay={150}>
            {recent.length === 0 ? <Empty icon="📒" title="تراکنشی نیست" /> : (
              <ul className="space-y-3">
                {recent.map((j: any) => (
                  <li key={j.id} className="flex items-center gap-3 text-[13px]">
                    <span className={`w-7 h-7 rounded-lg grid place-items-center text-[11px] shrink-0 ${j.type === "in" ? "bg-green/10 text-green" : "bg-red/10 text-red"}`}>{j.type === "in" ? "↑" : "↓"}</span>
                    <div className="flex-1 min-w-0"><div className="font-bold text-ink truncate">{j.title}</div><div className="text-[10px] text-mute">{jFa(j.dateJ)}</div></div>
                    <span className="font-black text-ink text-[12px] shrink-0">{j.kind === "goods" ? `${fa(j.bori)} بوجی` : fa(j.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>

      {has("accounts") && data.loans.length > 0 && (
        <Card title="قرض‌های ما" className="mt-4" delay={200} action={<Badge tone="red">{money(payable)}</Badge>}>
          <ul>
            {data.loans.map((l: any) => {
              const rem = (l.amount || 0) - (l.paid || 0);
              return (
                <li key={l.id} className="row-line">
                  <div className="flex items-center gap-2">
                    <button onClick={() => setOpenLoan(openLoan === l.id ? null : l.id)} className="flex-1 flex items-center gap-3 py-3.5 text-sm min-w-0">
                      <span className="flex-1 text-right font-bold text-ink truncate">{l.party}</span>
                      <Badge tone={rem > 0 ? "red" : "green"}>{rem > 0 ? money(rem, l.currency) : "تصفیه ✓"}</Badge>
                      <span className="text-mute text-[10px]">{openLoan === l.id ? "▲" : "▼"}</span>
                    </button>
                    <ActionsMenu items={canEdit ? [{ icon: "🗑️", label: "حذف", tone: "danger", onClick: () => app.commit([{ t: "del", c: "loans", id: l.id }], "حذف شد") }] : []} />
                  </div>
                  <Expander open={openLoan === l.id}>
                    <div className="pb-4 space-y-3">
                      <div className="text-[12px] text-mute">اصل: {money(l.amount, l.currency)} • پرداخت‌شده: {money(l.paid || 0, l.currency)} • {jFa(l.dateJ)}</div>
                      {canEdit && rem > 0 && <RepayBox onPay={(x: number) => repay(l, Math.min(x, rem))} />}
                    </div>
                  </Expander>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

function RepayBox({ onPay }: any) {
  const [x, setX] = useState(0);
  return <div className="flex items-end gap-2"><div className="flex-1"><NumInput label="بازپرداخت" value={x} onChange={setX} suffix="AFN" /></div><Btn variant="soft" onClick={() => { onPay(x); setX(0); }}>پرداخت</Btn></div>;
}
