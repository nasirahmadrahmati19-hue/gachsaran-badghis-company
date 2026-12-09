"use client";
import React, { useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, sum, jStr, jFa, jAddDays, weekdayOf, nid, CURRENCIES, CHART } from "@/lib/utils";
import { PageHead, Stat, Card, Btn, Input, NumInput, JDateInput, Sel, Empty, Expander, IconBtn, Badge, ActionsMenu } from "@/lib/ui";

export default function Accounts() {
  const app = useApp();
  const { data, tabs, canEdit } = app;
  const has = (t: string) => tabs.includes(t);
  const [openLoan, setOpenLoan] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState<any>({ party: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" });
  const [hideDemo, setHideDemo] = useState(typeof window !== "undefined" && localStorage.getItem("hideDemo") === "1");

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
  const recent = data.journal.slice(0, 6);

  const addLoan = async () => {
    if (!f.party.trim() || !f.amount) return app.toast("نام طرف و مبلغ لازم است", "err");
    const ops: Op[] = [
      { t: "set", c: "loans", id: nid(), d: { ...f, paid: 0, ts: Date.now() } },
      { t: "set", c: "journal", id: nid(), d: { dateJ: f.dateJ, title: `قرض از ${f.party}`, type: "in", amount: f.amount, currency: f.currency, source: "accounts", kind: "money", note: f.note, ts: Date.now() } }
    ];
    if (await app.commit(ops, "✅ قرض ثبت شد")) { setShowForm(false); setF({ party: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" }); }
  };
  const repay = async (l: any, x: number) => {
    if (!x) return;
    await app.commit([
      { t: "up", c: "loans", id: l.id, d: { paid: (l.paid || 0) + x } },
      { t: "set", c: "journal", id: nid(), d: { dateJ: jStr(), title: `بازپرداخت قرض ${l.party}`, type: "out", amount: x, currency: l.currency, source: "accounts", kind: "money", note: "", ts: Date.now() } }
    ], "✅ بازپرداخت ثبت شد");
  };

  return (
    <div>
      <PageHead icon="📊" title="حسابات" sub={`سلام ${app.user?.displayName?.split(" ")[0] || ""} 👋 — امروز ${jFa(jStr())}`}>{canEdit && has("accounts") && <Btn onClick={() => setShowForm(true)}>➕ ثبت قرض</Btn>}</PageHead>
      {app.isOwner && app.demoCount > 0 && !hideDemo && (
        <div className="mb-5 rounded-2xl border border-blue/30 bg-blue/10 px-5 py-3.5 flex flex-wrap items-center gap-3 animate-fadeUp">
          <span className="text-sm font-bold text-ink flex-1">📦 {fa(app.demoCount)} رکورد نمونه باقی مانده است.</span>
          <Btn variant="danger" onClick={app.wipeDemo}>🗑️ پاک کردن نمونه‌ها</Btn>
          <IconBtn title="پنهان کردن پیام" onClick={() => { localStorage.setItem("hideDemo", "1"); setHideDemo(true); }}>✕</IconBtn>
        </div>
      )}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <Stat icon="📦" label="بوجی در گدام" value={`${fa(stock)} بوجی`} sub="ورودی − خروجی" hue={CHART[0]} locked={!has("warehouse")} delay={0} />
        <Stat icon="💰" label="پول نقد (صندوق)" value={money(cashIn - cashOut)} sub={`وارد ${fa(cashIn)} • خارج ${fa(cashOut)}`} hue={CHART[4]} locked={!has("journal")} delay={70} />
        <Stat icon="📈" label="طلب ما" value={money(receivable)} sub="قرض مشتریان به ما" hue={CHART[2]} locked={!has("customers")} delay={140} />
        <Stat icon="📉" label="قرض ما" value={money(payable)} sub="بدهی ما به دیگران" hue={CHART[5]} locked={!has("accounts")} delay={210} />
      </div>
      <div className="grid lg:grid-cols-5 gap-4">
        <Card title="📈 جریان پول — ۷ روز اخیر (AFN)" className="lg:col-span-3" delay={260} action={<div className="flex gap-3 text-[11px] font-black"><span className="text-green">⬆️ وارد</span><span className="text-red">⬇️ خارج</span></div>}>
          {!has("journal") ? <Empty icon="🔒" title="دسترسی ندارید" /> : (
            <div className="flex items-end justify-between gap-2 h-44">
              {days.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group">
                  <div className="w-full flex items-end justify-center gap-1 h-32">
                    <div title={`وارد: ${fa(d.in)}`} className="w-3.5 rounded-t-md bg-gradient-to-t from-green/70 to-green transition-all duration-500 group-hover:brightness-125" style={{ height: `${(d.in / max) * 100}%`, minHeight: d.in ? 4 : 0 }} />
                    <div title={`خارج: ${fa(d.out)}`} className="w-3.5 rounded-t-md bg-gradient-to-t from-red/70 to-red transition-all duration-500 group-hover:brightness-125" style={{ height: `${(d.out / max) * 100}%`, minHeight: d.out ? 4 : 0 }} />
                  </div>
                  <span className="text-[10px] font-bold text-mute">{d.label}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="📒 آخرین تراکنش‌ها" className="lg:col-span-2" delay={330}>
          {!has("journal") ? <Empty icon="🔒" title="دسترسی ندارید" /> : recent.length === 0 ? <Empty icon="📒" title="هنوز تراکنشی نیست" /> : (
            <ul className="space-y-2.5">{recent.map((j: any) => (
              <li key={j.id} className="flex items-center gap-3 text-sm">
                <span className={`w-8 h-8 rounded-xl grid place-items-center text-xs ${j.type === "in" ? "bg-green/10 text-green" : "bg-red/10 text-red"}`}>{j.type === "in" ? "⬆️" : "⬇️"}</span>
                <div className="flex-1 min-w-0"><div className="font-bold text-ink truncate">{j.title}</div><div className="text-[10px] text-mute font-bold">{jFa(j.dateJ)}</div></div>
                <span className="font-black text-xs text-ink">{j.kind === "goods" ? `${fa(j.bori)} بوجی` : fa(j.amount)}</span>
              </li>))}</ul>
          )}
        </Card>
      </div>
      {has("accounts") && (
        <Card title="📉 قرض‌های ما" className="mt-4" delay={400} action={<Badge tone="red">باقی‌مانده: {money(payable)}</Badge>}>
          {data.loans.length === 0 ? <Empty icon="🤝" title="قرضی ثبت نشده" sub="از دکمه «ثبت قرض» استفاده کنید" /> : (
            <ul>
              {data.loans.map((l: any) => {
                const rem = (l.amount || 0) - (l.paid || 0);
                return (
                  <li key={l.id} className="row-line">
                    <div className="flex items-center gap-2">
                      <button onClick={() => setOpenLoan(openLoan === l.id ? null : l.id)} className="flex-1 flex items-center gap-3 py-3 text-sm min-w-0">
                        <span className="text-lg">🤝</span>
                        <span className="flex-1 text-right font-bold text-ink truncate">{l.party}</span>
                        <span className="text-[11px] text-mute font-bold">{jFa(l.dateJ)}</span>
                        <Badge tone={rem > 0 ? "red" : "green"}>{rem > 0 ? money(rem, l.currency) : "تصفیه ✅"}</Badge>
                        <span className="text-mute text-xs">{openLoan === l.id ? "▲" : "▼"}</span>
                      </button>
                      <ActionsMenu items={canEdit ? [{ icon: "🗑️", label: "حذف", tone: "danger", onClick: () => app.commit([{ t: "del", c: "loans", id: l.id }], "🗑️ قرض حذف شد") }] : []} />
                    </div>
                    <Expander open={openLoan === l.id}>
                      <div className="pb-4 pr-9 flex flex-wrap items-end gap-3">
                        <span className="text-xs font-bold text-mute">اصل: {money(l.amount, l.currency)} • پرداخت‌شده: {money(l.paid || 0, l.currency)}</span>
                        {canEdit && rem > 0 && <RepayBox onPay={(x: number) => repay(l, Math.min(x, rem))} />}
                      </div>
                    </Expander>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}
      {showForm && (
        <Card title="➕ ثبت قرض جدید" className="mt-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Input label="از چه کسی؟" value={f.party} onChange={(v: string) => setF({ ...f, party: v })} placeholder="نام طرف" />
            <NumInput label="مبلغ" value={f.amount} onChange={(v: number) => setF({ ...f, amount: v })} suffix={f.currency} />
            <Sel label="ارز" value={f.currency} onChange={(v: string) => setF({ ...f, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
            <JDateInput label="تاریخ" value={f.dateJ} onChange={(v: string) => setF({ ...f, dateJ: v })} />
            <div className="flex items-end gap-2"><Btn onClick={addLoan} className="flex-1">✅ ثبت</Btn><Btn variant="ghost" onClick={() => setShowForm(false)}>انصراف</Btn></div>
          </div>
        </Card>
      )}
    </div>
  );
}
function RepayBox({ onPay }: any) {
  const [x, setX] = useState(0);
  return <div className="flex items-end gap-2"><NumInput label="بازپرداخت" value={x} onChange={setX} suffix="AFN" /><Btn variant="soft" onClick={() => { onPay(x); setX(0); }}>💸 پرداخت</Btn></div>;
}
