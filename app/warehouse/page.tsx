"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, sum, nid, jStr, jFa, jValid } from "@/lib/utils";
import { PageHead, Card, Btn, Input, NumInput, JDateInput, SearchBox, Chip, Empty, Expander, Badge, Modal, ActionsMenu } from "@/lib/ui";

const blank = () => ({ kind: "in", bori: 0, variety: "گچ", party: "", dateJ: jStr(), note: "" });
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
  const rows = useMemo(() => data.warehouse.filter((m: any) => (filter === "all" || m.kind === filter) && (m.party + m.note).includes(q.trim())), [data.warehouse, q, filter]);

  const save = async () => {
    if (!form.bori || !form.party.trim()) return app.toast("تعداد و طرف لازم است", "err");
    if (!jValid(form.dateJ)) return app.toast("تاریخ نامعتبر", "err");
    if (form.kind === "out" && !form.id && form.bori > stock) return app.toast(`موجودی کافی نیست (${fa(stock)} بوجی)`, "err");
    const id = form.id || nid();
    const ops: Op[] = [{ t: form.id ? "up" : "set", c: "warehouse", id, d: { ...form, variety: "گچ", ts: form.ts || Date.now() } }];
    if (!form.id) ops.push({ t: "set", c: "journal", id: nid(), d: { dateJ: form.dateJ, title: `${form.kind === "in" ? "ورود" : "خروج"} ${fa(form.bori)} بوجی گچ — ${form.party}`, type: form.kind, amount: 0, currency: "AFN", source: "warehouse", kind: "goods", bori: form.bori, note: form.note, ts: Date.now() } });
    if (await app.commit(ops, form.kind === "in" ? "📈 رسید ثبت شد" : "📉 حواله ثبت شد")) setForm(null);
  };

  return (
    <div>
      <PageHead icon="📦" title="گدام" sub="موجودی بوجی گچ">
        {canEdit && <>
          <Btn onClick={() => setForm({ ...blank(), kind: "in" })}>📈 رسید</Btn>
          <Btn variant="soft" onClick={() => setForm({ ...blank(), kind: "out" })}>📉 حواله</Btn>
        </>}
      </PageHead>

      <div className="rounded-2xl bg-brand text-white p-6 mb-5 animate-fadeUp">
        <div className="text-[13px] opacity-80 font-bold mb-1">موجودی فعلی</div>
        <div className="text-[36px] font-black leading-none">{fa(stock)}<span className="text-lg mr-2 opacity-80">بوجی</span></div>
        <div className="flex gap-5 mt-4 text-[12px] font-bold">
          <span className="opacity-90">↑ ورود {fa(totalIn)}</span>
          <span className="opacity-90">↓ خروج {fa(totalOut)}</span>
        </div>
      </div>

      <Card delay={100}>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <SearchBox value={q} onChange={setQ} placeholder="جستجو…" />
          <Chip active={filter === "all"} onClick={() => setFilter("all")}>همه</Chip>
          <Chip active={filter === "in"} onClick={() => setFilter("in")}>↑ ورود</Chip>
          <Chip active={filter === "out"} onClick={() => setFilter("out")}>↓ خروج</Chip>
        </div>
        {rows.length === 0 ? <Empty icon="📦" title="حرکتی ثبت نشده" sub="رسید یا حواله ثبت کنید" /> : (
          <ul>
            {rows.map((m: any) => (
              <li key={m.id} className="row-line">
                <div className="flex items-center gap-2">
                  <button onClick={() => setOpen(open === m.id ? null : m.id)} className="flex-1 flex items-center gap-3 py-3.5 min-w-0">
                    <span className={`w-10 h-10 rounded-xl grid place-items-center text-sm shrink-0 ${m.kind === "in" ? "bg-green/10 text-green" : "bg-red/10 text-red"}`}>{m.kind === "in" ? "↑" : "↓"}</span>
                    <div className="flex-1 min-w-0 text-right">
                      <div className="font-bold text-ink text-[14px]">{fa(m.bori)} بوجی گچ</div>
                      <div className="text-[11px] text-mute truncate">{m.party} • {jFa(m.dateJ)}</div>
                    </div>
                    <span className="text-mute text-[10px]">{open === m.id ? "▲" : "▼"}</span>
                  </button>
                  <ActionsMenu items={canEdit ? [
                    { icon: "✏️", label: "ویرایش", onClick: () => setForm({ ...m }) },
                    { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => app.commit([{ t: "del", c: "warehouse", id: m.id }], "حذف شد") }
                  ] : []} />
                </div>
                <Expander open={open === m.id}>
                  <div className="pb-4 pr-13 text-[12px] text-mute space-y-1">
                    <div>{m.kind === "in" ? "رسید از" : "حواله به"}: {m.party}</div>
                    <div>تاریخ: {jFa(m.dateJ)}</div>
                    {m.note && <div>📝 {m.note}</div>}
                  </div>
                </Expander>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.kind === "in" ? "📈 رسید — ورود گچ" : "📉 حواله — خروج گچ"}>
        {form && <div className="space-y-4">
          <NumInput label="تعداد بوجی *" value={form.bori} onChange={(v: number) => setForm({ ...form, bori: v })} suffix="بوجی" hint={form.kind === "out" ? `موجودی: ${fa(stock)} بوجی` : undefined} />
          <Input label={form.kind === "in" ? "رسید از طرف کی *" : "به طرف (خریدار) *"} value={form.party} onChange={(v: string) => setForm({ ...form, party: v })} placeholder="نام طرف" />
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={save} className="w-full" size="lg">✅ ثبت</Btn>
        </div>}
      </Modal>
    </div>
  );
}
