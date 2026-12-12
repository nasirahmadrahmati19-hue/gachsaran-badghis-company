"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, pct, sum, nid, jStr, jFa, jValid, CURRENCIES, CHART } from "@/lib/utils";
import { PageHead, Card, Btn, Input, NumInput, JDateInput, Sel, Empty, Expander, Modal, Badge, ActionsMenu } from "@/lib/ui";

export default function Shareholders() {
  const app = useApp();
  const data = app.data;
  const canEdit = app.canEdit;

  const [form, setForm] = useState<any>(null);
  const [wd, setWd] = useState<any>(null);
  const [dp, setDp] = useState<any>(null);
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => {
    return [...data.shareholders].sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0) || b.amount - a.amount);
  }, [data.shareholders]);

  const total = sum(rows, (s: any) => s.amount);

  const withdrawals = useMemo(() => {
    return data.expenses.filter((e: any) => e.category === "برداشت سرمایه");
  }, [data.expenses]);

  const deposits = useMemo(() => {
    return data.journal.filter((j: any) => j.source === "shareholders" && j.kind === "money" && j.shareholder && j.type === "in");
  }, [data.journal]);

  const txns = useMemo(() => {
    const outList = withdrawals.map((e: any) => {
      return { id: e.id, title: e.title, amount: e.amount, currency: e.currency, dateJ: e.dateJ, ts: e.ts || 0, who: e.shareholderName, dir: "out" };
    });
    const inList = deposits.map((d: any) => {
      return { id: d.id, title: d.title, amount: d.amount, currency: d.currency, dateJ: d.dateJ, ts: d.ts || 0, who: d.shareholderName, dir: "in" };
    });
    return outList.concat(inList).sort((a: any, b: any) => b.ts - a.ts);
  }, [withdrawals, deposits]);

  const totalWd = sum(withdrawals, (e: any) => e.amount);
  const totalDp = sum(deposits.filter((d: any) => d.currency === "AFN"), (d: any) => d.amount);

  const newPartner = () => setForm({ name: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" });
  const newWd = (sid: string) => setWd({ title: "", amount: 0, currency: "AFN", shareholder: sid || "", dateJ: jStr(), note: "" });
  const newDp = (sid: string) => setDp({ title: "", amount: 0, currency: "AFN", shareholder: sid || "", dateJ: jStr(), note: "" });

  const savePartner = async () => {
    if (!form.name.trim() || !form.amount || !jValid(form.dateJ)) {
      app.toast("نام، مبلغ و تاریخ لازم است", "err");
      return;
    }
    const id = form.id || nid();
    const ops: Op[] = [{ t: form.id ? "up" : "set", c: "shareholders", id, d: { ...form, order: form.order ?? rows.length, ts: form.ts || Date.now() } }];
    if (!form.id) {
      ops.push({ t: "set", c: "journal", id: nid(), d: { dateJ: form.dateJ, title: "سرمایه‌گذاری " + form.name, type: "in", amount: form.amount, currency: form.currency, source: "shareholders", kind: "money", note: "", ts: Date.now() } });
    }
    const ok = await app.commit(ops, "🤝 ثبت شد");
    if (ok) setForm(null);
  };

  const saveWd = async () => {
    if (!wd.shareholder) { app.toast("سهام‌دار را انتخاب کنید", "err"); return; }
    if (!wd.title.trim() || !wd.amount || !jValid(wd.dateJ)) { app.toast("عنوان، مبلغ و تاریخ لازم است", "err"); return; }
    const sh = rows.find((s: any) => s.id === wd.shareholder);
    const name = sh ? sh.name : "";
    const id = nid();
    const jId = nid();
    const ops: Op[] = [
      { t: "set", c: "expenses", id, d: { title: wd.title, amount: wd.amount, currency: wd.currency, category: "برداشت سرمایه", shareholder: wd.shareholder, shareholderName: name, dateJ: wd.dateJ, note: wd.note || "", jId, ts: Date.now() } },
      { t: "set", c: "journal", id: jId, d: { dateJ: wd.dateJ, title: "برداشت از حساب " + name + " — " + wd.title, type: "out", amount: wd.amount, currency: wd.currency, source: "shareholders", kind: "money", note: wd.note || "", ts: Date.now() } }
    ];
    const ok = await app.commit(ops, "💸 برداشت از حساب " + name + " ثبت شد");
    if (ok) setWd(null);
  };

  const saveDp = async () => {
    if (!dp.shareholder) { app.toast("سهام‌دار را انتخاب کنید", "err"); return; }
    if (!dp.title.trim() || !dp.amount || !jValid(dp.dateJ)) { app.toast("عنوان، مبلغ و تاریخ لازم است", "err"); return; }
    const sh = rows.find((s: any) => s.id === dp.shareholder);
    const name = sh ? sh.name : "";
    const id = nid();
    const ops: Op[] = [
      { t: "set", c: "journal", id, d: { dateJ: dp.dateJ, title: "واریز به حساب " + name + " — " + dp.title, type: "in", amount: dp.amount, currency: dp.currency, source: "shareholders", kind: "money", note: dp.note || "", shareholder: dp.shareholder, shareholderName: name, ts: Date.now() } }
    ];
    const ok = await app.commit(ops, "💚 واریز به حساب " + name + " ثبت شد");
    if (ok) setDp(null);
  };

  const partnerOptions = [{ v: "", l: "— انتخاب کنید —" }].concat(rows.map((s: any) => ({ v: s.id, l: s.name })));
  const currencyOptions = CURRENCIES.map((c: string) => ({ v: c, l: c }));

  return (
    <div>
      <PageHead icon="🤝" title="سهام‌داران" sub="سرمایه، واریز و برداشت‌ها">
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <Btn variant="soft" onClick={() => newDp("")}>💚 واریز</Btn>
            <Btn variant="danger" onClick={() => newWd("")}>💸 برداشت</Btn>
            <Btn onClick={newPartner}>➕ سهام‌دار</Btn>
          </div>
        ) : null}
      </PageHead>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="rounded-2xl bg-brand text-white p-4">
          <div className="text-[11px] opacity-80 font-bold mb-1.5">سرمایه</div>
          <div className="text-[18px] font-black leading-tight">{fa(total)}</div>
        </div>
        <div className="rounded-2xl bg-green/10 p-4">
          <div className="text-[11px] text-green font-bold mb-1.5">💚 واریز</div>
          <div className="text-[18px] font-black text-green leading-tight">{fa(totalDp)}</div>
        </div>
        <div className="rounded-2xl bg-red/10 p-4">
          <div className="text-[11px] text-red font-bold mb-1.5">💸 برداشت</div>
          <div className="text-[18px] font-black text-red leading-tight">{fa(totalWd)}</div>
        </div>
        <div className="rounded-2xl bg-surface border border-line p-4">
          <div className="text-[11px] text-mute font-bold mb-1.5">مانده</div>
          <div className="text-[18px] font-black text-ink leading-tight">{fa(total - totalWd + totalDp)}</div>
        </div>
      </div>

      <Card title="سهام‌داران" delay={100}>
        {rows.length === 0 ? (
          <Empty icon="🤝" title="شریکی ثبت نشده" />
        ) : (
          <ul>
            {rows.map((s: any, i: number) => (
              <li key={s.id} className="row-line">
                <div className="flex items-center gap-2">
                  <button onClick={() => setOpen(open === s.id ? null : s.id)} className="flex-1 flex items-center gap-3 py-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl grid place-items-center font-black text-white text-sm shrink-0" style={{ background: CHART[i % CHART.length] }}>{s.name?.[0]}</span>
                    <div className="flex-1 min-w-0 text-right">
                      <div className="font-bold text-ink text-[14px] truncate">{s.name}</div>
                      <div className="text-[11px] text-mute">{jFa(s.dateJ)}</div>
                    </div>
                    <div className="text-left shrink-0">
                      <div className="font-black text-ink text-[13px]">{money(s.amount, s.currency)}</div>
                      <Badge tone="gold">{pct(total ? (s.amount / total) * 100 : 0)}</Badge>
                    </div>
                    <span className="text-mute text-[10px]">{open === s.id ? "▲" : "▼"}</span>
                  </button>
                  <ActionsMenu items={canEdit ? [
                    { icon: "💚", label: "واریز به این حساب", onClick: () => newDp(s.id) },
                    { icon: "💸", label: "برداشت از این حساب", onClick: () => newWd(s.id) },
                    { icon: "✏️", label: "ویرایش", onClick: () => setForm({ ...s }) },
                    { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => app.commit([{ t: "del", c: "shareholders", id: s.id }], "حذف شد") }
                  ] : []} />
                </div>
                <Expander open={open === s.id}>
                  <div className="pb-4 pr-12 text-[12px] text-mute space-y-2">
                    <div>سرمایه: {money(s.amount, s.currency)}</div>
                    <div>سهم: {pct(total ? (s.amount / total) * 100 : 0)}</div>
                    {s.note ? <div>📝 {s.note}</div> : null}
                    {canEdit ? (
                      <div className="flex gap-2 pt-1">
                        <Btn variant="soft" size="sm" onClick={() => newDp(s.id)}>💚 واریز</Btn>
                        <Btn variant="danger" size="sm" onClick={() => newWd(s.id)}>💸 برداشت</Btn>
                      </div>
                    ) : null}
                  </div>
                </Expander>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="فهرست واریزها و برداشت‌ها" className="mt-4" delay={150}>
        {txns.length === 0 ? (
          <Empty icon="📒" title="تراکنشی ثبت نشده" sub="از دکمه‌های واریز یا برداشت استفاده کنید" />
        ) : (
          <ul>
            {txns.map((t: any) => (
              <li key={t.id} className="row-line flex items-center gap-3 py-3.5">
                <span className={"w-9 h-9 rounded-xl grid place-items-center text-sm shrink-0 " + (t.dir === "in" ? "bg-green/10 text-green" : "bg-red/10 text-red")}>{t.dir === "in" ? "↑" : "↓"}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-ink text-[13px] truncate">{t.title}</div>
                  <div className="text-[11px] text-mute truncate">{t.who ? "حساب " + t.who + " • " : ""}{jFa(t.dateJ)}</div>
                </div>
                <span className={"font-black text-[13px] shrink-0 " + (t.dir === "in" ? "text-green" : "text-red")}>{money(t.amount, t.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "ویرایش سهام‌دار" : "سهام‌دار جدید"}>
        {form ? (
          <div className="space-y-4">
            <Input label="نام *" value={form.name} onChange={(v: string) => setForm({ ...form, name: v })} />
            <div className="grid grid-cols-2 gap-3">
              <NumInput label="سرمایه *" value={form.amount} onChange={(v: number) => setForm({ ...form, amount: v })} suffix={form.currency} />
              <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={currencyOptions} />
            </div>
            <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
            <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
            <Btn onClick={savePartner} className="w-full" size="lg">✅ ثبت</Btn>
          </div>
        ) : null}
      </Modal>

      <Modal open={!!wd} onClose={() => setWd(null)} title="💸 برداشت از حساب سهام‌دار">
        {wd ? (
          <div className="space-y-4">
            <Sel label="از حساب کدام سهام‌دار؟ *" value={wd.shareholder} onChange={(v: string) => setWd({ ...wd, shareholder: v })} options={partnerOptions} />
            <Input label="بابت چه چیزی؟ *" value={wd.title} onChange={(v: string) => setWd({ ...wd, title: v })} placeholder="مثلاً خرید مواد" />
            <div className="grid grid-cols-2 gap-3">
              <NumInput label="مبلغ *" value={wd.amount} onChange={(v: number) => setWd({ ...wd, amount: v })} suffix={wd.currency} />
              <Sel label="ارز" value={wd.currency} onChange={(v: string) => setWd({ ...wd, currency: v })} options={currencyOptions} />
            </div>
            <JDateInput label="تاریخ" value={wd.dateJ} onChange={(v: string) => setWd({ ...wd, dateJ: v })} />
            <Input label="یادداشت" value={wd.note} onChange={(v: string) => setWd({ ...wd, note: v })} />
            <Btn onClick={saveWd} className="w-full" size="lg" variant="danger">✅ ثبت برداشت</Btn>
          </div>
        ) : null}
      </Modal>

      <Modal open={!!dp} onClose={() => setDp(null)} title="💚 واریز به حساب سهام‌دار">
        {dp ? (
          <div className="space-y-4">
            <Sel label="به حساب کدام سهام‌دار؟ *" value={dp.shareholder} onChange={(v: string) => setDp({ ...dp, shareholder: v })} options={partnerOptions} />
            <Input label="بابت چه چیزی؟ *" value={dp.title} onChange={(v: string) => setDp({ ...dp, title: v })} placeholder="مثلاً دریافت وجه نقد از شریک" />
            <div className="grid grid-cols-2 gap-3">
              <NumInput label="مبلغ *" value={dp.amount} onChange={(v: number) => setDp({ ...dp, amount: v })} suffix={dp.currency} />
              <Sel label="ارز" value={dp.currency} onChange={(v: string) => setDp({ ...dp, currency: v })} options={currencyOptions} />
            </div>
            <JDateInput label="تاریخ" value={dp.dateJ} onChange={(v: string) => setDp({ ...dp, dateJ: v })} />
            <Input label="یادداشت" value={dp.note} onChange={(v: string) => setDp({ ...dp, note: v })} />
            <Btn onClick={saveDp} className="w-full" size="lg" variant="soft">✅ ثبت واریز</Btn>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
