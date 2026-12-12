"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, sum, nid, jStr, jFa, jValid, CURRENCIES } from "@/lib/utils";
import { PageHead, Card, Btn, NumInput, JDateInput, Sel, SearchBox, Empty, Drawer, Modal, ActionsMenu, Expander } from "@/lib/ui";

export default function Invoices() {
  const app = useApp();
  const { data, canEdit, biz } = app;
  const [q, setQ] = useState("");
  const [form, setForm] = useState<any>(null);
  const [view, setView] = useState<any>(null);
  const [adv, setAdv] = useState(false);

  useEffect(() => {
    const open = new URLSearchParams(location.search).get("open");
    if (open) { const inv = data.invoices.find((i: any) => i.id === open); if (inv) setView(inv); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.invoices.length]);

  const rows = useMemo(() => data.invoices.filter((i: any) => (i.customerName + String(i.no)).includes(q.trim())), [data.invoices, q]);
  const totalA = sum(data.invoices.filter((i: any) => i.currency === "AFN"), (i: any) => i.total);
  const totalKg = sum(data.invoices, (i: any) => (i.bori || 0) * (i.weight || 0));
  const blank = () => ({ customerId: "", customerName: "", bori: 0, price: 0, currency: "AFN", discount: 0, dateJ: jStr(), variety: "گچ", weight: 0 });
  const calc = (f: any) => Math.max(0, (f.bori || 0) * (f.price || 0) - (f.discount || 0));
  const kg = (f: any) => (f.bori || 0) * (f.weight || 0);
  const nextNo = data.invoices.reduce((a: number, i: any) => Math.max(a, i.no || 0), 0) + 1;
  const stock = sum(data.warehouse, (m: any) => m.kind === "in" ? m.bori : -m.bori);

  const selectCustomer = (id: string) => { const c = data.customers.find((x: any) => x.id === id); setForm({ ...form, customerId: id, customerName: c?.name || "" }); };

  const save = async () => {
    if (!form.customerName) return app.toast("مشتری را انتخاب کنید", "err");
    if (!form.bori || !form.price) return app.toast("تعداد و قیمت لازم است", "err");
    if (!jValid(form.dateJ)) return app.toast("تاریخ نامعتبر", "err");
    const total = calc(form), weight = form.weight || 0, totalW = kg(form), no = form.no || nextNo;
    if (!form.id && form.bori > stock) return app.toast(`موجودی کافی نیست (${fa(stock)} بوجی)`, "err");
    const id = form.id || nid(), jId = form.jId || nid(), mId = form.mId || nid(), gId = form.gId || nid();
    const ops: Op[] = [
      { t: form.id ? "up" : "set", c: "invoices", id, d: { ...form, variety: "گچ", weight, no, total, jId, mId, gId, ts: form.ts || Date.now() } },
      { t: form.id ? "up" : "set", c: "journal", id: jId, d: { dateJ: form.dateJ, title: `فاکتور ${fa(no)} — ${form.customerName}`, type: "in", amount: total, currency: form.currency, source: "invoices", kind: "money", note: "", ts: form.ts || Date.now() } },
      { t: form.id ? "up" : "set", c: "warehouse", id: mId, d: { kind: "out", bori: form.bori, variety: "گچ", party: form.customerName, dateJ: form.dateJ, note: `فاکتور ${fa(no)}`, weight, ts: form.ts || Date.now() } },
      { t: form.id ? "up" : "set", c: "journal", id: gId, d: { dateJ: form.dateJ, title: `خروج ${fa(form.bori)} بوجی گچ — فاکتور ${fa(no)}`, type: "out", amount: 0, currency: "AFN", source: "warehouse", kind: "goods", bori: form.bori, note: "", ts: form.ts || Date.now() } }
    ];
    if (await app.commit(ops, "🧾 فاکتور ثبت شد")) setForm(null);
  };
  const del = async (inv: any) => {
    const ops: Op[] = [{ t: "del", c: "invoices", id: inv.id }];
    [inv.jId, inv.mId, inv.gId].forEach((x: string, i: number) => { if (x) ops.push({ t: "del", c: i === 1 ? "warehouse" : "journal", id: x }); });
    if (await app.commit(ops, "حذف شد")) setView(null);
  };
  const shareText = (inv: any) => `🧾 فاکتور — ${biz}\nشماره: ${fa(inv.no)}\nتاریخ: ${jFa(inv.dateJ)}\nمشتری: ${inv.customerName}\n${fa(inv.bori)} بوجی گچ × ${fa(inv.price)} ${inv.currency}\nوزن کل: ${fa((inv.bori || 0) * (inv.weight || 0))} kg\nجمع: ${money(inv.total, inv.currency)} ✅`;
  const share = async (inv: any) => {
    const text = shareText(inv);
    if (navigator.share) { try { await navigator.share({ title: `فاکتور ${fa(inv.no)}`, text }); return; } catch {} }
    try { await navigator.clipboard.writeText(text); app.toast("📋 کپی شد"); } catch { window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank"); }
  };

  return (
    <div>
      <PageHead icon="🧾" title="فاکتور" sub="فروش بوجی گچ">
        {canEdit && <Btn onClick={() => { setForm(blank()); setAdv(false); }}>➕ فاکتور جدید</Btn>}
      </PageHead>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="rounded-2xl bg-surface border border-line p-4"><div className="text-[11px] text-mute font-bold mb-1.5">تعداد</div><div className="text-[20px] font-black text-ink">{fa(data.invoices.length)}</div></div>
        <div className="rounded-2xl bg-surface border border-line p-4"><div className="text-[11px] text-mute font-bold mb-1.5">فروش AFN</div><div className="text-[18px] font-black text-green leading-tight">{fa(totalA)}</div></div>
        <div className="rounded-2xl bg-surface border border-line p-4"><div className="text-[11px] text-mute font-bold mb-1.5">وزن کل</div><div className="text-[18px] font-black text-teal leading-tight">{fa(totalKg)}<span className="text-xs"> kg</span></div></div>
      </div>

      <Card delay={100}>
        <div className="mb-4"><SearchBox value={q} onChange={setQ} placeholder="جستجوی مشتری یا شماره…" /></div>
        {rows.length === 0 ? <Empty icon="🧾" title="فاکتوری نیست" action={canEdit && <Btn onClick={() => setForm(blank())}>➕ اولین فاکتور</Btn>} /> : (
          <ul>
            {rows.map((inv: any) => (
              <li key={inv.id} className="row-line flex items-center gap-2">
                <span className="w-10 h-10 rounded-xl bg-brand/10 grid place-items-center font-black text-brand text-[12px] shrink-0">#{fa(inv.no)}</span>
                <button onClick={() => setView(inv)} className="flex-1 min-w-0 text-right py-3.5">
                  <div className="font-bold text-ink text-[14px] truncate">{inv.customerName}</div>
                  <div className="text-[11px] text-mute">{fa(inv.bori)} بوجی • {jFa(inv.dateJ)}</div>
                </button>
                <span className="font-black text-ink text-[13px] shrink-0">{money(inv.total, inv.currency)}</span>
                <ActionsMenu items={[
                  { icon: "👁", label: "مشاهده", onClick: () => setView(inv) },
                  { icon: "📤", label: "اشتراک", onClick: () => share(inv) },
                  canEdit && { icon: "✏️", label: "ویرایش", onClick: () => { setForm({ ...inv, weight: inv.weight || 0 }); setAdv(true); } },
                  canEdit && { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => del(inv) }
                ]} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? `ویرایش فاکتور #${fa(form.no)}` : `فاکتور جدید #${fa(nextNo)}`} wide>
        {form && <div className="space-y-4">
          <Sel label="مشتری *" value={form.customerId} onChange={selectCustomer} options={[{ v: "", l: "— انتخاب کنید —" }, ...data.customers.map((c: any) => ({ v: c.id, l: c.name }))]} />
          {data.customers.length === 0 && <div className="rounded-xl bg-amber/10 px-4 py-3 text-[12px] font-bold text-ink">⚠️ ابتدا در تب مشتریان، مشتری ثبت کنید.</div>}
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="تعداد بوجی *" value={form.bori} onChange={(v: number) => setForm({ ...form, bori: v })} suffix="بوجی" hint={`موجودی: ${fa(stock)}`} />
            <NumInput label="قیمت فی *" value={form.price} onChange={(v: number) => setForm({ ...form, price: v })} suffix={form.currency} />
          </div>
          <button onClick={() => setAdv(!adv)} className="text-[13px] font-bold text-brand flex items-center gap-2">{adv ? "▲" : "▼"} وزن، تخفیف و ارز</button>
          <Expander open={adv}>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <NumInput label="وزن هر بوجی" value={form.weight} onChange={(v: number) => setForm({ ...form, weight: v })} suffix="kg" />
              <NumInput label="تخفیف" value={form.discount} onChange={(v: number) => setForm({ ...form, discount: v })} suffix={form.currency} />
              <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
            </div>
          </Expander>
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <div className="rounded-2xl bg-brand/5 border border-brand/20 p-4 space-y-2">
            <div className="flex items-center justify-between"><span className="text-[13px] font-bold text-mute">جمع کل</span><span className="text-[22px] font-black text-brand">{money(calc(form), form.currency)}</span></div>
            {form.weight > 0 && <div className="flex items-center justify-between text-[12px]"><span className="text-mute font-bold">وزن کل</span><span className="font-black text-teal">{fa(kg(form))} kg</span></div>}
          </div>
          <Btn onClick={save} className="w-full" size="lg">✅ ثبت فاکتور</Btn>
        </div>}
      </Modal>

      <Drawer open={!!view} onClose={() => setView(null)} title={`فاکتور #${view ? fa(view.no) : ""}`}>
        {view && <>
          <div className="print-area rounded-2xl border border-line bg-raise p-6" dir="rtl">
            <div className="flex items-center justify-between border-b border-dashed border-line pb-4 mb-4">
              <div className="flex items-center gap-3">
                <img src="/icon.svg" alt="" className="w-11 h-11 rounded-xl" />
                <div><div className="font-black text-[16px] text-ink">{biz}</div><div className="text-[10px] text-mute">هرات • خاجه کله</div></div>
              </div>
              <div className="text-left"><div className="font-black text-brand">#{fa(view.no)}</div><div className="text-[10px] text-mute">{jFa(view.dateJ)}</div></div>
            </div>
            <table className="w-full text-[13px]">
              <tbody>
                <tr className="border-b border-line"><td className="py-2.5 text-mute">مشتری</td><td className="py-2.5 font-black text-ink text-left">{view.customerName}</td></tr>
                <tr className="border-b border-line"><td className="py-2.5 text-mute">جنس</td><td className="py-2.5 font-bold text-ink text-left">{fa(view.bori)} بوجی گچ</td></tr>
                <tr className="border-b border-line"><td className="py-2.5 text-mute">وزن هر بوجی</td><td className="py-2.5 font-bold text-ink text-left">{fa(view.weight || 0)} kg</td></tr>
                <tr className="border-b border-line"><td className="py-2.5 text-mute">وزن کل</td><td className="py-2.5 font-black text-teal text-left">{fa((view.bori || 0) * (view.weight || 0))} kg</td></tr>
                <tr className="border-b border-line"><td className="py-2.5 text-mute">قیمت فی</td><td className="py-2.5 font-bold text-ink text-left">{money(view.price, view.currency)}</td></tr>
                <tr><td className="py-2.5 text-mute">تخفیف</td><td className="py-2.5 font-bold text-ink text-left">{money(view.discount || 0, view.currency)}</td></tr>
              </tbody>
            </table>
            <div className="mt-4 rounded-xl bg-brand text-white px-4 py-3 flex items-center justify-between"><span className="font-bold text-[13px]">جمع کل</span><span className="font-black text-lg">{money(view.total, view.currency)}</span></div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 no-print">
            <Btn onClick={() => share(view)}>📤 اشتراک</Btn>
            <Btn variant="soft" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(shareText(view))}`, "_blank")}>💬 واتساپ</Btn>
            <Btn variant="soft" onClick={() => window.print()}>🖨️ چاپ</Btn>
            <Btn variant="ghost" onClick={async () => { await navigator.clipboard.writeText(shareText(view)); app.toast("کپی شد"); }}>📋 کپی</Btn>
          </div>
        </>}
      </Drawer>
    </div>
  );
}
