"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, sum, nid, jStr, jFa, jValid, CURRENCIES } from "@/lib/utils";
import { PageHead, Stat, Card, Btn, Input, NumInput, JDateInput, Sel, SearchBox, Empty, Drawer, Modal, ActionsMenu } from "@/lib/ui";

export default function Invoices() {
  const app = useApp();
  const { data, canEdit, biz } = app;
  const [q, setQ] = useState("");
  const [form, setForm] = useState<any>(null);
  const [view, setView] = useState<any>(null);

  useEffect(() => {
    const open = new URLSearchParams(location.search).get("open");
    if (open) { const inv = data.invoices.find((i: any) => i.id === open); if (inv) setView(inv); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.invoices.length]);

  const rows = useMemo(() => data.invoices.filter((i: any) => (i.customerName + String(i.no)).includes(q.trim())), [data.invoices, q]);
  const totalA = sum(data.invoices.filter((i: any) => i.currency === "AFN"), (i: any) => i.total);
  const totalBags = sum(data.invoices, (i: any) => i.bori);
  const totalKg = sum(data.invoices, (i: any) => (i.bori || 0) * (i.weight || 0));
  const blank = () => ({ customerId: "", customerName: "", bori: 0, price: 0, currency: "AFN", discount: 0, dateJ: jStr(), variety: "گچ", weight: 0 });
  const calc = (f: any) => Math.max(0, (f.bori || 0) * (f.price || 0) - (f.discount || 0));
  const kg = (f: any) => (f.bori || 0) * (f.weight || 0);
  const nextNo = data.invoices.reduce((a: number, i: any) => Math.max(a, i.no || 0), 0) + 1;
  const stock = sum(data.warehouse, (m: any) => m.kind === "in" ? m.bori : -m.bori);

  const selectCustomer = (id: string) => {
    const c = data.customers.find((x: any) => x.id === id);
    setForm({ ...form, customerId: id, customerName: c?.name || "" });
  };

  const save = async () => {
    if (!form.customerId && !form.customerName.trim()) return app.toast("مشتری را انتخاب کنید", "err");
    if (!form.bori || !form.price) return app.toast("تعداد و قیمت لازم است", "err");
    if (!jValid(form.dateJ)) return app.toast("تاریخ نامعتبر", "err");
    const total = calc(form), weight = form.weight || 0, totalW = kg(form), no = form.no || nextNo;
    if (!form.id && form.bori > stock) return app.toast(`موجودی گدام کافی نیست (${fa(stock)} بوجی)`, "err");
    const id = form.id || nid(), jId = form.jId || nid(), mId = form.mId || nid(), gId = form.gId || nid();
    const ops: Op[] = [
      { t: form.id ? "up" : "set", c: "invoices", id, d: { ...form, variety: "گچ", weight, no, total, jId, mId, gId, ts: form.ts || Date.now() } },
      { t: form.id ? "up" : "set", c: "journal", id: jId, d: { dateJ: form.dateJ, title: `فاکتور ${fa(no)} — ${form.customerName}`, type: "in", amount: total, currency: form.currency, source: "invoices", kind: "money", note: "", ts: form.ts || Date.now() } },
      { t: form.id ? "up" : "set", c: "warehouse", id: mId, d: { kind: "out", bori: form.bori, variety: "گچ", party: form.customerName, dateJ: form.dateJ, note: `فاکتور ${fa(no)}`, weight, ts: form.ts || Date.now() } },
      { t: form.id ? "up" : "set", c: "journal", id: gId, d: { dateJ: form.dateJ, title: `خروج ${fa(form.bori)} بوجی گچ (${fa(totalW)} kg) — فاکتور ${fa(no)}`, type: "out", amount: 0, currency: "AFN", source: "warehouse", kind: "goods", bori: form.bori, note: "", ts: form.ts || Date.now() } }
    ];
    if (await app.commit(ops, "🧾 فاکتور ثبت شد — گدام و روزنامچه به‌روز شد")) setForm(null);
  };

  const del = async (inv: any) => {
    const ops: Op[] = [{ t: "del", c: "invoices", id: inv.id }];
    [inv.jId, inv.mId, inv.gId].forEach((x: string, i: number) => { if (x) ops.push({ t: "del", c: i === 1 ? "warehouse" : "journal", id: x }); });
    if (await app.commit(ops, "🗑️ فاکتور و اثراتش حذف شد")) setView(null);
  };

  const shareText = (inv: any) =>
    `🧾 فاکتور فروش — ${biz}\nشماره: ${fa(inv.no)}\nتاریخ: ${jFa(inv.dateJ)}\nمشتری: ${inv.customerName}\n${fa(inv.bori)} بوجی گچ × ${fa(inv.price)} ${inv.currency}\nوزن هر بوجی: ${fa(inv.weight || 0)} kg\nوزن کل: ${fa((inv.bori || 0) * (inv.weight || 0))} kg\nتخفیف: ${fa(inv.discount || 0)}\n————————\nجمع کل: ${money(inv.total, inv.currency)} ✅\n${location.origin}/invoices?open=${inv.id}`;
  const share = async (inv: any) => {
    const text = shareText(inv);
    if (navigator.share) { try { await navigator.share({ title: `فاکتور ${fa(inv.no)}`, text }); return; } catch {} }
    try { await navigator.clipboard.writeText(text); app.toast("📋 متن فاکتور کپی شد"); }
    catch { window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank"); }
  };

  return (
    <div>
      <PageHead icon="🧾" title="فاکتور" sub="فروش بوجی گچ — کسر خودکار از گدام، ثبت در روزنامچه">
        {canEdit && <Btn onClick={() => setForm(blank())}>➕ فاکتور جدید</Btn>}
      </PageHead>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <Stat icon="🧾" label="تعداد فاکتورها" value={fa(data.invoices.length)} hue="#F2B33D" />
        <Stat icon="💰" label="مجموع فروش (AFN)" value={money(totalA)} hue="#2F9E44" delay={70} />
        <Stat icon="📦" label="بوجی فروخته‌شده" value={`${fa(totalBags)} بوجی`} hue="#3E63DD" delay={140} />
        <Stat icon="⚖️" label="وزن کل فروخته‌شده" value={`${fa(totalKg)} kg`} hue="#12A5A5" delay={210} />
      </div>

      <Card delay={200}>
        <div className="mb-4"><SearchBox value={q} onChange={setQ} placeholder="جستجوی مشتری یا شماره فاکتور…" /></div>
        {rows.length === 0 ? <Empty icon="🧾" title="فاکتوری نیست" action={canEdit && <Btn onClick={() => setForm(blank())}>➕ اولین فاکتور</Btn>} /> : (
          <ul>
            {rows.map((inv: any) => (
              <li key={inv.id} className="row-line flex items-center gap-3 py-3 text-sm">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold/25 to-brand/15 grid place-items-center font-black text-brand shrink-0">#{fa(inv.no)}</span>
                <button onClick={() => setView(inv)} className="flex-1 min-w-0 text-right">
                  <div className="font-black text-ink truncate">{inv.customerName}</div>
                  <div className="text-[10px] text-mute font-bold">{jFa(inv.dateJ)} • {fa(inv.bori)} بوجی گچ • {fa((inv.bori || 0) * (inv.weight || 0))} kg</div>
                </button>
                <span className="font-black text-ink shrink-0">{money(inv.total, inv.currency)}</span>
                <ActionsMenu items={[
                  { icon: "👁", label: "مشاهده فاکتور", onClick: () => setView(inv) },
                  { icon: "📤", label: "اشتراک‌گذاری", onClick: () => share(inv) },
                  canEdit && { icon: "✏️", label: "ویرایش", onClick: () => setForm({ ...inv, variety: "گچ", weight: inv.weight || 0 }) },
                  canEdit && { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => del(inv) }
                ]} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? `✏️ ویرایش فاکتور #${fa(form.no)}` : `➕ فاکتور جدید #${fa(nextNo)}`} wide>
        {form && <div className="space-y-3">
          <Sel label="مشتری *" value={form.customerId} onChange={selectCustomer} options={[{ v: "", l: "— مشتری را انتخاب کنید —" }, ...data.customers.map((c: any) => ({ v: c.id, l: c.name }))]} />
          {data.customers.length === 0 && (
            <div className="rounded-xl bg-amber/10 border border-amber/30 px-4 py-3 text-xs font-bold text-ink leading-6">
              ⚠️ هنوز مشتری‌ای ثبت نشده. ابتدا در تب <b>مشتریان 👥</b> مشتری ثبت کنید، سپس اینجا فاکتور بسازید.
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <NumInput label="تعداد بوجی *" value={form.bori} onChange={(v: number) => setForm({ ...form, bori: v })} suffix="بوجی" />
            <NumInput label="وزن هر بوجی (دستی)" value={form.weight} onChange={(v: number) => setForm({ ...form, weight: v })} suffix="kg" />
            <NumInput label="قیمت فی *" value={form.price} onChange={(v: number) => setForm({ ...form, price: v })} suffix={form.currency} />
            <NumInput label="تخفیف" value={form.discount} onChange={(v: number) => setForm({ ...form, discount: v })} suffix={form.currency} />
            <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-gradient-to-l from-brand/10 to-gold/10 border border-brand/25 px-4 py-3 flex items-center justify-between"><span className="text-sm font-bold text-mute">جمع کل:</span><span className="text-xl font-black text-brand">{money(calc(form), form.currency)}</span></div>
            <div className="rounded-xl bg-gradient-to-l from-teal/10 to-blue/10 border border-teal/25 px-4 py-3 flex items-center justify-between"><span className="text-sm font-bold text-mute">وزن کل:</span><span className="text-xl font-black text-teal">{fa(kg(form))} kg</span></div>
          </div>
          <Btn onClick={save} className="w-full">✅ ثبت فاکتور + کسر از گدام + روزنامچه</Btn>
        </div>}
      </Modal>

      <Drawer open={!!view} onClose={() => setView(null)} title={`🧾 فاکتور #${view ? fa(view.no) : ""}`}>
        {view && <>
          <div className="print-area rounded-2xl border-2 border-line bg-raise p-6" dir="rtl">
            <div className="flex items-center justify-between border-b-2 border-dashed border-line pb-4 mb-4">
              <div className="flex items-center gap-3">
                <img src="/icon.svg" alt="" className="w-12 h-12 rounded-xl" />
                <div><div className="font-black text-lg text-ink">{biz}</div><div className="text-[11px] font-bold text-mute">هرات • خاجه کله — فاکتور فروش گچ</div></div>
              </div>
              <div className="text-left"><div className="font-black text-brand text-lg">#{fa(view.no)}</div><div className="text-[11px] font-bold text-mute">{jFa(view.dateJ)}</div></div>
            </div>
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b border-line"><td className="py-2.5 font-bold text-mute">مشتری</td><td className="py-2.5 font-black text-ink text-left">{view.customerName}</td></tr>
                <tr className="border-b border-line"><td className="py-2.5 font-bold text-mute">جنس</td><td className="py-2.5 font-bold text-ink text-left">{fa(view.bori)} بوجی گچ</td></tr>
                <tr className="border-b border-line"><td className="py-2.5 font-bold text-mute">وزن هر بوجی</td><td className="py-2.5 font-bold text-ink text-left">{fa(view.weight || 0)} kg</td></tr>
                <tr className="border-b border-line"><td className="py-2.5 font-bold text-mute">وزن کل</td><td className="py-2.5 font-black text-teal text-left">{fa((view.bori || 0) * (view.weight || 0))} kg</td></tr>
                <tr className="border-b border-line"><td className="py-2.5 font-bold text-mute">قیمت فی</td><td className="py-2.5 font-bold text-ink text-left">{money(view.price, view.currency)}</td></tr>
                <tr className="border-b border-line"><td className="py-2.5 font-bold text-mute">تخفیف</td><td className="py-2.5 font-bold text-ink text-left">{money(view.discount || 0, view.currency)}</td></tr>
              </tbody>
            </table>
            <div className="mt-4 rounded-xl bg-gradient-to-l from-brand to-amber text-white px-4 py-3 flex items-center justify-between"><span className="font-bold text-sm">جمع کل</span><span className="font-black text-xl">{money(view.total, view.currency)}</span></div>
            <p className="mt-4 text-center text-[10px] font-bold text-mute">تشکر از معامله شما ✅ — {biz}</p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 no-print">
            <Btn onClick={() => share(view)}>📤 اشتراک‌گذاری</Btn>
            <Btn variant="soft" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(shareText(view))}`, "_blank")}>💬 واتساپ</Btn>
            <Btn variant="soft" onClick={() => window.print()}>🖨️ چاپ / PDF</Btn>
            <Btn variant="dark" onClick={async () => { await navigator.clipboard.writeText(shareText(view)); app.toast("📋 کپی شد"); }}>📋 کپی متن</Btn>
          </div>
        </>}
      </Drawer>
    </div>
  );
}
