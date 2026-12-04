"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, sum, nid, jStr } from "@/lib/utils";
import { PageHead, Stat, Card, Btn, Input, NumInput, SearchBox, SortBtn, Empty, Expander, Badge, Modal, Drawer, cx } from "@/lib/ui";

const blank = { name: "", phone: "", note: "", cash: 0, debt: 0, loanRequest: 0 };

export default function Customers() {
  const app = useApp();
  const { data, canEdit } = app;
  const [q, setQ] = useState("");
  const [sort, setSort] = useState({ k: "ts", dir: "desc" });
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState<any>(null); // null | {id?, ...}
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<any>(null);
  const [act, setAct] = useState<{ c: any; kind: string } | null>(null);
  const [amt, setAmt] = useState(0);

  const rows = useMemo(() => {
    let r = data.customers.filter((c: any) => (c.name + c.phone + c.note).includes(q.trim()));
    r = [...r].sort((a: any, b: any) => {
      const va = sort.k === "name" ? a.name : a[sort.k] || 0, vb = sort.k === "name" ? b.name : b[sort.k] || 0;
      const cmp = typeof va === "string" ? va.localeCompare(vb, "fa") : va - vb;
      return sort.dir === "desc" ? -cmp : cmp;
    });
    return r;
  }, [data.customers, q, sort]);

  const save = async () => {
    if (!form.name.trim()) return app.toast("نام مشتری لازم است", "err");
    const id = form.id || nid();
    const ok = await app.commit([{ t: form.id ? "up" : "set", c: "customers", id, d: { ...form, ts: form.ts || Date.now() } }], form.id ? "✏️ مشتری ویرایش شد" : "✅ مشتری ثبت شد");
    if (ok) setForm(null);
  };

  const doAct = async () => {
    if (!act || !amt) return app.toast("مبلغ را وارد کنید", "err");
    const c = act.c; const ops: Op[] = [];
    const J = (title: string, type: string) => ops.push({ t: "set", c: "journal", id: nid(), d: { dateJ: jStr(), title, type, amount: amt, currency: "AFN", source: "customers", kind: "money", note: "", ts: Date.now() } });
    if (act.kind === "deposit") { ops.push({ t: "up", c: "customers", id: c.id, d: { cash: (c.cash || 0) + amt } }); J(`دریافت پول از ${c.name}`, "in"); }
    if (act.kind === "withdraw") { ops.push({ t: "up", c: "customers", id: c.id, d: { cash: Math.max(0, (c.cash || 0) - amt) } }); J(`پرداخت پول به ${c.name}`, "out"); }
    if (act.kind === "giveDebt") { ops.push({ t: "up", c: "customers", id: c.id, d: { debt: (c.debt || 0) + amt } }); J(`قرض به ${c.name}`, "out"); }
    if (act.kind === "repayDebt") { ops.push({ t: "up", c: "customers", id: c.id, d: { debt: Math.max(0, (c.debt || 0) - amt) } }); J(`بازپرداخت قرض ${c.name}`, "in"); }
    if (act.kind === "request") { ops.push({ t: "up", c: "customers", id: c.id, d: { loanRequest: amt } }); }
    if (await app.commit(ops, "✅ ثبت شد")) { setAct(null); setAmt(0); }
  };

  const bulkDelete = async () => {
    const ops: Op[] = [...sel].map(id => ({ t: "del", c: "customers", id }));
    if (await app.commit(ops, `🗑️ ${fa(sel.size)} مشتری حذف شد`)) setSel(new Set());
  };
  const toggleSel = (id: string) => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const history = detail ? data.journal.filter((j: any) => j.title?.includes(detail.name)) : [];

  const actLabels: any = { deposit: "➕ دریافت پول", withdraw: "➖ پرداخت پول", giveDebt: "📉 قرض دادن", repayDebt: "📈 بازپرداخت قرض", request: "🙋 درخواست قرض" };

  return (
    <div>
      <PageHead icon="👥" title="مشتریان" sub={`${fa(data.customers.length)} مشتری ثبت‌شده`}>
        {canEdit && <Btn onClick={() => setForm({ ...blank })}>➕ مشتری جدید</Btn>}
      </PageHead>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <Stat icon="👥" label="تعداد مشتریان" value={fa(data.customers.length)} hue="#F2B33D" />
        <Stat icon="💰" label="پول نزد ما" value={money(sum(data.customers, (c: any) => c.cash))} hue="#2F9E44" delay={70} />
        <Stat icon="📉" label="قرض دارند (طلب ما)" value={money(sum(data.customers, (c: any) => c.debt))} hue="#E5484D" delay={140} />
        <Stat icon="🙋" label="درخواست قرض" value={money(sum(data.customers, (c: any) => c.loanRequest))} hue="#3E63DD" delay={210} />
      </div>

      <Card delay={260}>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <SearchBox value={q} onChange={setQ} placeholder="جستجوی نام، شماره…" />
          <div className="flex items-center gap-4">
            <SortBtn label="نام" k="name" sort={sort} setSort={setSort} />
            <SortBtn label="پول" k="cash" sort={sort} setSort={setSort} />
            <SortBtn label="قرض" k="debt" sort={sort} setSort={setSort} />
          </div>
          {sel.size > 0 && canEdit && <Btn variant="danger" onClick={bulkDelete}>🗑️ حذف {fa(sel.size)} انتخاب‌شده</Btn>}
        </div>

        {rows.length === 0 ? <Empty icon="👥" title="مشتری‌ای یافت نشد" sub="اولین مشتری را ثبت کنید" action={canEdit && <Btn onClick={() => setForm({ ...blank })}>➕ مشتری جدید</Btn>} /> : (
          <ul>
            {canEdit && (
              <li className="pb-2 border-b border-line flex items-center gap-2 text-xs font-bold text-mute">
                <input type="checkbox" checked={sel.size === rows.length && rows.length > 0} onChange={e => setSel(e.target.checked ? new Set(rows.map((r: any) => r.id)) : new Set())} className="accent-brand w-4 h-4" />
                انتخاب همه
              </li>
            )}
            {rows.map((c: any) => (
              <li key={c.id} className="row-line">
                <div className="flex items-center gap-3 py-3">
                  {canEdit && <input type="checkbox" checked={sel.has(c.id)} onChange={() => toggleSel(c.id)} className="accent-brand w-4 h-4 shrink-0" />}
                  <button onClick={() => setOpen(open === c.id ? null : c.id)} className="flex-1 flex items-center gap-3 text-sm min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold/30 to-brand/20 grid place-items-center font-black text-brand shrink-0">{c.name?.[0] || "؟"}</div>
                    <div className="flex-1 min-w-0 text-right">
                      <div className="font-black text-ink truncate">{c.name}</div>
                      <div className="text-[10px] text-mute font-bold" dir="ltr">{fa(c.phone || "—")}</div>
                    </div>
                    <span className="hidden sm:block text-xs font-black text-green">{fa(c.cash || 0)}</span>
                    <span className="hidden sm:block text-xs font-black text-red">{fa(c.debt || 0)}</span>
                    {c.loanRequest > 0 && <Badge tone="blue">🙋 {fa(c.loanRequest)}</Badge>}
                    <span className="text-mute text-xs">{open === c.id ? "▲" : "▼"}</span>
                  </button>
                </div>
                <Expander open={open === c.id}>
                  <div className="pb-4 pr-12 space-y-3">
                    {c.note && <p className="text-xs text-mute font-bold">📝 {c.note}</p>}
                    <div className="flex flex-wrap gap-2">
                      <Btn variant="soft" onClick={() => setDetail(c)}>📒 تاریخچه</Btn>
                      {canEdit && <>
                        {["deposit", "withdraw", "giveDebt", "repayDebt", "request"].map(k => (
                          <Btn key={k} variant="soft" onClick={() => { setAct({ c, kind: k }); setAmt(k === "request" ? c.loanRequest || 0 : 0); }}>{actLabels[k]}</Btn>
                        ))}
                        <Btn variant="ghost" onClick={() => setForm({ ...c })}>✏️ ویرایش</Btn>
                        <Btn variant="danger" onClick={() => app.commit([{ t: "del", c: "customers", id: c.id }], "🗑️ مشتری حذف شد")}>🗑️ حذف</Btn>
                      </>}
                    </div>
                  </div>
                </Expander>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "✏️ ویرایش مشتری" : "➕ مشتری جدید"}>
        {form && <div className="space-y-3">
          <Input label="نام *" value={form.name} onChange={(v: string) => setForm({ ...form, name: v })} placeholder="نام کامل" />
          <Input label="شماره تماس" value={form.phone} onChange={(v: string) => setForm({ ...form, phone: v })} placeholder="۰۷۹۹…" />
          <div className="grid grid-cols-3 gap-3">
            <NumInput label="پول نزد ما" value={form.cash} onChange={(v: number) => setForm({ ...form, cash: v })} suffix="AFN" />
            <NumInput label="قرض دارد" value={form.debt} onChange={(v: number) => setForm({ ...form, debt: v })} suffix="AFN" />
            <NumInput label="درخواست قرض" value={form.loanRequest} onChange={(v: number) => setForm({ ...form, loanRequest: v })} suffix="AFN" />
          </div>
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <div className="flex gap-2 pt-2"><Btn onClick={save} className="flex-1">✅ ذخیره</Btn><Btn variant="ghost" onClick={() => setForm(null)}>انصراف</Btn></div>
        </div>}
      </Modal>

      <Modal open={!!act} onClose={() => setAct(null)} title={act ? `${actLabels[act.kind]} — ${act.c.name}` : ""}>
        <div className="space-y-4">
          <NumInput label="مبلغ (AFN)" value={amt} onChange={setAmt} suffix="AFN" />
          <Btn onClick={doAct} className="w-full">✅ ثبت و درج در روزنامچه</Btn>
        </div>
      </Modal>

      <Drawer open={!!detail} onClose={() => setDetail(null)} title={detail ? `📒 تاریخچه ${detail.name}` : ""}>
        {detail && <>
          <div className="grid grid-cols-3 gap-3 mb-5">
            <Stat icon="💰" label="پول" value={fa(detail.cash || 0)} hue="#2F9E44" />
            <Stat icon="📉" label="قرض" value={fa(detail.debt || 0)} hue="#E5484D" delay={60} />
            <Stat icon="🙋" label="درخواست" value={fa(detail.loanRequest || 0)} hue="#3E63DD" delay={120} />
          </div>
          {history.length === 0 ? <Empty title="تراکنشی یافت نشد" /> : (
            <ul className="space-y-2">
              {history.map((j: any) => (
                <li key={j.id} className={cx("flex items-center gap-3 rounded-xl border border-line p-3 text-sm")}>
                  <span>{j.type === "in" ? "⬆️" : "⬇️"}</span>
                  <span className="flex-1 font-bold text-ink">{j.title}</span>
                  <span className="font-black">{fa(j.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </>}
      </Drawer>
    </div>
  );
}
