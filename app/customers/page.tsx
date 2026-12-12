"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, sum, nid, jStr, jFa } from "@/lib/utils";
import { PageHead, Card, Btn, Input, NumInput, SearchBox, SortBtn, Empty, Expander, Badge, Modal, Drawer, ActionsMenu } from "@/lib/ui";

const blank = { name: "", phone: "", note: "", cash: 0, debt: 0, loanRequest: 0 };
export default function Customers() {
  const app = useApp();
  const { data, canEdit } = app;
  const [q, setQ] = useState("");
  const [sort, setSort] = useState({ k: "ts", dir: "desc" });
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);
  const [act, setAct] = useState<{ c: any; kind: string } | null>(null);
  const [amt, setAmt] = useState(0);
  const [showAdv, setShowAdv] = useState(false);

  const rows = useMemo(() => {
    let r = data.customers.filter((c: any) => (c.name + c.phone + c.note).includes(q.trim()));
    return [...r].sort((a: any, b: any) => {
      const va = sort.k === "name" ? a.name : a[sort.k] || 0, vb = sort.k === "name" ? b.name : b[sort.k] || 0;
      const cmp = typeof va === "string" ? va.localeCompare(vb, "fa") : va - vb;
      return sort.dir === "desc" ? -cmp : cmp;
    });
  }, [data.customers, q, sort]);

  const save = async () => {
    if (!form.name.trim()) return app.toast("نام لازم است", "err");
    const id = form.id || nid();
    if (await app.commit([{ t: form.id ? "up" : "set", c: "customers", id, d: { ...form, ts: form.ts || Date.now() } }], form.id ? "ویرایش شد" : "ثبت شد")) setForm(null);
  };
  const doAct = async () => {
    if (!act || !amt) return app.toast("مبلغ را وارد کنید", "err");
    const c = act.c; const ops: Op[] = [];
    const J = (title: string, type: string) => ops.push({ t: "set", c: "journal", id: nid(), d: { dateJ: jStr(), title, type, amount: amt, currency: "AFN", source: "customers", kind: "money", note: "", ts: Date.now() } });
    if (act.kind === "deposit") { ops.push({ t: "up", c: "customers", id: c.id, d: { cash: (c.cash || 0) + amt } }); J(`دریافت از ${c.name}`, "in"); }
    if (act.kind === "withdraw") { ops.push({ t: "up", c: "customers", id: c.id, d: { cash: Math.max(0, (c.cash || 0) - amt) } }); J(`پرداخت به ${c.name}`, "out"); }
    if (act.kind === "giveDebt") { ops.push({ t: "up", c: "customers", id: c.id, d: { debt: (c.debt || 0) + amt } }); J(`قرض به ${c.name}`, "out"); }
    if (act.kind === "repayDebt") { ops.push({ t: "up", c: "customers", id: c.id, d: { debt: Math.max(0, (c.debt || 0) - amt) } }); J(`بازپرداخت ${c.name}`, "in"); }
    if (await app.commit(ops, "✅ ثبت شد")) { setAct(null); setAmt(0); }
  };
  const history = detail ? data.journal.filter((j: any) => j.title?.includes(detail.name)) : [];
  const actLabels: any = { deposit: "دریافت پول", withdraw: "پرداخت پول", giveDebt: "قرض دادن", repayDebt: "بازپرداخت قرض" };

  return (
    <div>
      <PageHead icon="👥" title="مشتریان" sub={`${fa(data.customers.length)} مشتری`}>
        {canEdit && <Btn onClick={() => { setForm({ ...blank }); setShowAdv(false); }}>➕ مشتری جدید</Btn>}
      </PageHead>

      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="rounded-2xl bg-surface border border-line p-4">
          <div className="text-[12px] text-mute font-bold mb-1.5">💰 پول نزد ما</div>
          <div className="text-[20px] font-black text-green">{money(sum(data.customers, (c: any) => c.cash))}</div>
        </div>
        <div className="rounded-2xl bg-surface border border-line p-4">
          <div className="text-[12px] text-mute font-bold mb-1.5">📉 طلب ما</div>
          <div className="text-[20px] font-black text-red">{money(sum(data.customers, (c: any) => c.debt))}</div>
        </div>
      </div>

      <Card delay={100}>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <SearchBox value={q} onChange={setQ} placeholder="جستجوی نام یا شماره…" />
          <SortBtn label="نام" k="name" sort={sort} setSort={setSort} />
          <SortBtn label="پول" k="cash" sort={sort} setSort={setSort} />
          <SortBtn label="قرض" k="debt" sort={sort} setSort={setSort} />
        </div>
        {rows.length === 0 ? <Empty icon="👥" title="مشتری‌ای نیست" sub="اولین مشتری را ثبت کنید" action={canEdit && <Btn onClick={() => setForm({ ...blank })}>➕ مشتری جدید</Btn>} /> : (
          <ul>
            {rows.map((c: any) => (
              <li key={c.id} className="row-line">
                <div className="flex items-center gap-2">
                  <button onClick={() => setOpen(open === c.id ? null : c.id)} className="flex-1 flex items-center gap-3 py-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-brand/10 grid place-items-center font-black text-brand text-sm shrink-0">{c.name?.[0] || "؟"}</div>
                    <div className="flex-1 min-w-0 text-right">
                      <div className="font-bold text-ink text-[14px] truncate">{c.name}</div>
                      <div className="text-[11px] text-mute" dir="ltr">{fa(c.phone || "—")}</div>
                    </div>
                    <div className="text-left shrink-0 space-y-0.5">
                      {c.cash > 0 && <div className="text-[12px] font-black text-green">{fa(c.cash)}</div>}
                      {c.debt > 0 && <div className="text-[12px] font-black text-red">{fa(c.debt)}</div>}
                    </div>
                    <span className="text-mute text-[10px]">{open === c.id ? "▲" : "▼"}</span>
                  </button>
                  <ActionsMenu items={[
                    { icon: "📒", label: "تاریخچه", onClick: () => setDetail(c) },
                    canEdit && { icon: "✏️", label: "ویرایش", onClick: () => { setForm({ ...c }); setShowAdv(true); } },
                    canEdit && { icon: "🗑️", label: "حذف", tone: "danger", onClick: () => app.commit([{ t: "del", c: "customers", id: c.id }], "حذف شد") }
                  ]} />
                </div>
                <Expander open={open === c.id}>
                  <div className="pb-4 pr-13 space-y-3">
                    {c.note && <p className="text-[12px] text-mute">📝 {c.note}</p>}
                    {canEdit && (
                      <div className="grid grid-cols-2 gap-2">
                        {["deposit", "withdraw", "giveDebt", "repayDebt"].map(k => (
                          <Btn key={k} variant="soft" size="sm" onClick={() => { setAct({ c, kind: k }); setAmt(0); }}>{actLabels[k]}</Btn>
                        ))}
                      </div>
                    )}
                  </div>
                </Expander>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "ویرایش مشتری" : "مشتری جدید"}>
        {form && <div className="space-y-4">
          <Input label="نام *" value={form.name} onChange={(v: string) => setForm({ ...form, name: v })} placeholder="نام کامل" />
          <Input label="شماره تماس" value={form.phone} onChange={(v: string) => setForm({ ...form, phone: v })} placeholder="۰۷۹۹…" />
          <button onClick={() => setShowAdv(!showAdv)} className="text-[13px] font-bold text-brand flex items-center gap-2">
            {showAdv ? "▲" : "▼"} اطلاعات مالی
          </button>
          <Expander open={showAdv}>
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <NumInput label="پول نزد ما" value={form.cash} onChange={(v: number) => setForm({ ...form, cash: v })} suffix="AFN" />
                <NumInput label="قرض دارد" value={form.debt} onChange={(v: number) => setForm({ ...form, debt: v })} suffix="AFN" />
              </div>
              <NumInput label="درخواست قرض" value={form.loanRequest} onChange={(v: number) => setForm({ ...form, loanRequest: v })} suffix="AFN" />
            </div>
          </Expander>
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={save} className="w-full" size="lg">✅ ذخیره</Btn>
        </div>}
      </Modal>

      <Modal open={!!act} onClose={() => setAct(null)} title={act ? `${actLabels[act.kind]} — ${act.c.name}` : ""}>
        <div className="space-y-4"><NumInput label="مبلغ" value={amt} onChange={setAmt} suffix="AFN" /><Btn onClick={doAct} className="w-full" size="lg">✅ ثبت</Btn></div>
      </Modal>

      <Drawer open={!!detail} onClose={() => setDetail(null)} title={detail ? `تاریخچه ${detail.name}` : ""}>
        {detail && <>
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="rounded-xl bg-raise p-4"><div className="text-[11px] text-mute font-bold mb-1">پول نزد ما</div><div className="text-lg font-black text-green">{fa(detail.cash || 0)}</div></div>
            <div className="rounded-xl bg-raise p-4"><div className="text-[11px] text-mute font-bold mb-1">قرض</div><div className="text-lg font-black text-red">{fa(detail.debt || 0)}</div></div>
          </div>
          {history.length === 0 ? <Empty icon="📒" title="تراکنشی نیست" /> : (
            <ul className="space-y-2">{history.map((j: any) => (
              <li key={j.id} className="flex items-center gap-3 rounded-xl bg-raise p-3 text-[13px]">
                <span className={j.type === "in" ? "text-green" : "text-red"}>{j.type === "in" ? "↑" : "↓"}</span>
                <span className="flex-1 font-bold text-ink truncate">{j.title}</span>
                <span className="font-black shrink-0">{fa(j.amount)}</span>
              </li>))}</ul>
          )}
        </>}
      </Drawer>
    </div>
  );
}
