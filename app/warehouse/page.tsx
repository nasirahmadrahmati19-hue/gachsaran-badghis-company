"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, sum, nid, jStr, jFa, jValid, CHART } from "@/lib/utils";
import { PageHead, Stat, Card, Btn, Input, NumInput, JDateInput, Sel, SearchBox, Chip, Empty, Expander, Badge, Modal } from "@/lib/ui";

const blank = () => ({ kind: "in", bori: 0, variety: "گندم درجه یک", party: "", dateJ: jStr(), note: "" });

export default function Warehouse() {
  const app = useApp();
  const { data, canEdit } = app;
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState<any>(null);

  const stock = sum(data.warehouse, (m: any) => m.kind === "in" ? m.bori : -m.bori);
  const totalIn = sum(data.warehouse.filter((m: any) => m.kind === "in"), (m: any) => m.bori);
  const totalOut = sum(data.warehouse.filter((m: any) => m.kind === "out"), (m: any) => m.bori);
  const varieties = [...new Set(data.warehouse.map((m: any) => m.variety))];

  const rows = useMemo(() => data.warehouse.filter((m: any) =>
    (filter === "all" || m.kind === filter) && (m.variety + m.party + m.note).includes(q.trim())
  ), [data.warehouse, q, filter]);

  const trend = useMemo(() => {
    const asc = [...data.warehouse].sort((a: any, b: any) => a.ts - b.ts);
    let s = 0; return asc.map((m: any) => (s += m.kind === "in" ? m.bori : -m.bori));
  }, [data.warehouse]);
  const tMax = Math.max(1, ...trend);
  const pts = trend.map((v, i) => `${(i / Math.max(1, trend.length - 1)) * 100},${40 - (v / tMax) * 36}`).join(" ");

  const save = async () => {
    if (!form.bori || !form.party.trim()) return app.toast("تعداد بوجی و طرف معامله لازم است", "err");
    if (!jValid(form.dateJ)) return app.toast("تاریخ شمسی نامعتبر است", "err");
    if (form.kind === "out" && !form.id && form.bori > stock) return app.toast(`موجودی کافی نیست — موجودی: ${fa(stock)} بوجی`, "err");
    const id = form.id || nid();
    const ops: Op[] = [{ t: form.id ? "up" : "set", c: "warehouse", id, d: { ...form, ts: form.ts || Date.now() } }];
    if (!form.id) ops.push({ t: "set", c: "journal", id: nid(), d: { dateJ: form.dateJ, title: `${form.kind === "in" ? "ورود" : "خروج"} ${fa(form.bori)} بوجی ${form.variety} — ${form.party}`, type: form.kind, amount: 0, currency: "AFN", source: "warehouse", kind: "goods", bori: form.bori, note: form.note, ts: Date.now() } });
    if (await app.commit(ops, form.kind === "in" ? "📈 رسید ثبت شد" : "📉 حواله ثبت شد")) setForm(null);
  };

  return (
    <div>
      <PageHead icon="🌾" title="گدام" sub="موجودی بر حسب بوجی — رسید و حواله">
        {canEdit && <>
          <Btn onClick={() => setForm({ ...blank(), kind: "in" })}>📈 رسید (ورود)</Btn>
          <Btn variant="soft" onClick={() => setForm({ ...blank(), kind: "out" })}>📉 حواله (خروج)</Btn>
        </>}
      </PageHead>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Stat icon="🌾" label="موجودی فعلی" value={`${fa(stock)} بوجی`} hue={CHART[0]} sub={varieties.map(v => `${v}: ${fa(sum(data.warehouse.filter((m: any) => m.variety === v), (m: any) => m.kind === "in" ? m.bori : -m.bori))}`).join(" • ")} />
        <Stat icon="⬆️" label="مجموع ورودی" value={`${fa(totalIn)} بوجی`} hue={CHART[4]} delay={70} />
        <Stat icon="⬇️" label="مجموع خروجی" value={`${fa(totalOut)} بوجی`} hue={CHART[5]} delay={140} />
      </div>

      {trend.length > 1 && (
        <Card title="📈 روند موجودی" className="mb-4" delay={200}>
          <svg viewBox="0 0 100 42" className="w-full h-24" preserveAspectRatio="none">
            <defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F2B33D" stopOpacity=".35" /><stop offset="1" stopColor="#F2B33D" stopOpacity="0" /></linearGradient></defs>
            <polygon points={`0,40 ${pts} 100,40`} fill="url(#wg)" />
            <polyline points={pts} fill="none" stroke="#F2B33D" strokeWidth="1.2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </Card>
      )}

      <Card delay={260}>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <SearchBox value={q} onChange={setQ} placeholder="جستجوی نوع، طرف…" />
          <div className="flex gap-2">
            <Chip active={filter === "all"} onClick={() => setFilter("all")}>همه</Chip>
            <Chip active={filter === "in"} onClick={() => setFilter("in")}>⬆️ ورودی</Chip>
            <Chip active={filter === "out"} onClick={() => setFilter("out")}>⬇️ خروجی</Chip>
          </div>
        </div>
        {rows.length === 0 ? <Empty title="حرکتی ثبت نشده" sub="رسید خرید یا حواله فروش را ثبت کنید" /> : (
          <ul>
            {rows.map((m: any) => (
              <li key={m.id} className="row-line">
                <button onClick={() => setOpen(open === m.id ? null : m.id)} className="w-full flex items-center gap-3 py-3 text-sm">
                  <span className={`w-9 h-9 rounded-xl grid place-items-center ${m.kind === "in" ? "bg-green/12" : "bg-red/12"}`}>{m.kind === "in" ? "⬆️" : "⬇️"}</span>
                  <div className="flex-1 min-w-0 text-right">
                    <div className="font-black text-ink truncate">{fa(m.bori)} بوجی — {m.variety}</div>
                    <div className="text-[10px] text-mute font-bold">{m.party} • {jFa(m.dateJ)}</div>
                  </div>
                  <Badge tone={m.kind === "in" ? "green" : "red"}>{m.kind === "in" ? "رسید" : "حواله"}</Badge>
                  <span className="text-mute text-xs">{open === m.id ? "▲" : "▼"}</span>
                </button>
                <Expander open={open === m.id}>
                  <div className="pb-4 pr-12 flex flex-wrap items-center gap-2">
                    {m.note && <span className="text-xs text-mute font-bold flex-1">📝 {m.note}</span>}
                    {canEdit && <>
                      <Btn variant="ghost" onClick={() => setForm({ ...m })}>✏️ ویرایش</Btn>
                      <Btn variant="danger" onClick={() => app.commit([{ t: "del", c: "warehouse", id: m.id }], "🗑️ حذف شد")}>🗑️ حذف</Btn>
                    </>}
                  </div>
                </Expander>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.kind === "in" ? "📈 رسید — ورود بوجی" : "📉 حواله — خروج بوجی"}>
        {form && <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="تعداد بوجی *" value={form.bori} onChange={(v: number) => setForm({ ...form, bori: v })} suffix="بوجی" />
            <Sel label="نوع بوجی" value={form.variety} onChange={(v: string) => setForm({ ...form, variety: v })} options={["گندم درجه یک", "گندم درجه دو", "آرد", "جو", "دیگر"].map(v => ({ v, l: v }))} />
          </div>
          <Input label={form.kind === "in" ? "از طرف (فروشنده) *" : "به طرف (خریدار) *"} value={form.party} onChange={(v: string) => setForm({ ...form, party: v })} />
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={save} className="w-full">✅ ثبت و درج در روزنامچه</Btn>
        </div>}
      </Modal>
    </div>
  );
}
