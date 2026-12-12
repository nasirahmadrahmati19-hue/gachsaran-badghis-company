"use client";
import React, { useMemo, useState } from "react";
import { useApp, Op } from "@/lib/store";
import { fa, money, pct, sum, nid, jStr, jFa, jValid, CURRENCIES, CHART } from "@/lib/utils";
import { PageHead, Card, Btn, Input, NumInput, JDateInput, Sel, Empty, Expander, Modal, Badge, ActionsMenu, SearchBox, Chip, cx } from "@/lib/ui";

export default function Shareholders() {
  const app = useApp();
  const { data, canEdit } = app;
  const [form, setForm] = useState<any>(null);
  const [wd, setWd] = useState<any>(null);
  const [dep, setDep] = useState<any>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");

  const rows = useMemo(
    () => [...data.shareholders].sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0) || b.amount - a.amount),
    [data.shareholders]
  );
  const total = sum(rows, (s: any) => s.amount);

  const deposits = useMemo(
    () => data.journal.filter((j: any) => j.deposit === true && j.shareholder),
    [data.journal]
  );
  const withdrawals = useMemo(
    () => data.expenses.filter((e: any) => e.shareholder || e.category === "برداشت سرمایه"),
    [data.expenses]
  );
  const totalDep = sum(deposits.filter((d: any) => d.currency === "AFN"), (d: any) => d.amount);
  const totalWd = sum(withdrawals.filter((e: any) => e.currency === "AFN"), (e: any) => e.amount);

  const ledger = useMemo(() => {
    const list = [
      ...deposits.map((d: any) => ({ ...d, _kind: "in", _src: "journal" })),
      ...withdrawals.map((e: any) => ({ ...e, _kind: "out", _src: "expense" }))
    ];
    return list
      .filter((x: any) => (filter === "all" || x._kind === filter))
      .filter((x: any) => ((x.shareholderName || "") + (x.title || "") + (x.note || "")).includes(q.trim()))
      .sort((a: any, b: any) => (b.ts || 0) - (a.ts || 0));
  }, [deposits, withdrawals, filter, q]);

  const depOf = (id: string) => sum(deposits.filter((d: any) => d.shareholder === id), (d: any) => d.amount);
  const wdOf = (id: string) => sum(withdrawals.filter((e: any) => e.shareholder === id), (e: any) => e.amount);

  const save = async () => {
    if (!form.name.trim() || !form.amount || !jValid(form.dateJ)) return app.toast("نام، مبلغ و تاریخ معتبر لازم است", "err");
    const id = form.id || nid();
    const ops: Op[] = [{ t: form.id ? "up" : "set", c: "shareholders", id, d: { ...form, order: form.order ?? rows.length, ts: form.ts || Date.now() } }];
    if (!form.id) ops.push({ t: "set", c: "journal", id: nid(), d: { dateJ: form.dateJ, title: `سرمایه‌گذاری اولیه ${form.name}`, type: "in", amount: form.amount, currency: form.currency, source: "shareholders", kind: "money", note: "", ts: Date.now() } });
    if (await app.commit(ops, "🤝 ثبت شد")) setForm(null);
  };

  const saveDep = async () => {
    if (!dep.shareholder) return app.toast("سهام‌دار را انتخاب کنید", "err");
    if (!dep.amount || dep.amount <= 0) return app.toast("مبلغ واریز را وارد کنید", "err");
    if (!jValid(dep.dateJ)) return app.toast("تاریخ نامعتبر است", "err");
    const sh = rows.find((s: any) => s.id === dep.shareholder);
    if (!sh) return app.toast("سهام‌دار یافت نشد", "err");
    const jId = nid();
    const label = dep.title?.trim() || "افزایش سرمایه";
    const ops: Op[] = [
      { t: "up", c: "shareholders", id: sh.id, d: { amount: (sh.amount || 0) + dep.amount } },
      { t: "set", c: "journal", id: jId, d: { dateJ: dep.dateJ, title: `واریز به حساب ${sh.name} — ${label}`, type: "in", amount: dep.amount, currency: dep.currency, source: "shareholders", kind: "money", note: dep.note || "", deposit: true, shareholder: sh.id, shareholderName: sh.name, ts: Date.now() } }
    ];
    if (await app.commit(ops, `💰 ${money(dep.amount, dep.currency)} به حساب ${sh.name} واریز شد`)) setDep(null);
  };

  const saveWd = async () => {
    if (!wd.shareholder) return app.toast("سهام‌دار را انتخاب کنید", "err");
    if (!wd.title.trim() || !wd.amount || !jValid(wd.dateJ)) return app.toast("عنوان، مبلغ و تاریخ معتبر لازم است", "err");
    const sh = rows.find((s: any) => s.id === wd.shareholder);
    const name = sh?.name || "";
    const id = nid(), jId = nid();
    const ops: Op[] = [
      { t: "set", c: "expenses", id, d: { title: wd.title, amount: wd.amount, currency: wd.currency, category: "برداشت سرمایه", shareholder: wd.shareholder, shareholderName: name, dateJ: wd.dateJ, note: wd.note || "", jId, ts: Date.now() } },
      { t: "set", c: "journal", id: jId, d: { dateJ: wd.dateJ, title: `برداشت از حساب ${name} — ${wd.title}`, type: "out", amount: wd.amount, currency: wd.currency, source: "shareholders", kind: "money", note: wd.note || "", shareholder: wd.shareholder, shareholderName: name, ts: Date.now() } }
    ];
    if (await app.commit(ops, `💸 برداشت از ${name} ثبت شد`)) setWd(null);
  };

  const delLedger = async (x: any) => {
    if (x._src === "journal") {
      const sh = rows.find((s: any) => s.id === x.shareholder);
      const ops: Op[] = [{ t: "del", c: "journal", id: x.id }];
      if (sh) ops.push({ t: "up", c: "shareholders", id: sh.id, d: { amount: Math.max(0, (sh.amount || 0) - (x.amount || 0)) } });
      await app.commit(ops, "🗑️ واریز حذف و سرمایه اصلاح شد");
    } else {
      const ops: Op[] = [{ t: "del", c: "expenses", id: x.id }];
      if (x.jId) ops.push({ t: "del", c: "journal", id: x.jId });
      await app.commit(ops, "🗑️ برداشت حذف شد");
    }
  };

  const openDep = (id = "") => setDep({ shareholder: id, title: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" });
  const openWd = (id = "") => setWd({ shareholder: id, title: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" });
  const depSh = dep ? rows.find((s: any) => s.id === dep.shareholder) : null;
  const wdSh = wd ? rows.find((s: any) => s.id === wd.shareholder) : null;

  const kpis = [
    { label: "سرمایه کل", value: fa(total), tone: "bg-brand text-white", sub: `${fa(rows.length)} سهام‌دار` },
    { label: "واریزی‌ها", value: fa(totalDep), tone: "bg-green/10 text-green", sub: `${fa(deposits.length)} واریز` },
    { label: "برداشت‌ها", value: fa(totalWd), tone: "bg-red/10 text-red", sub: `${fa(withdrawals.length)} برداشت` },
    { label: "مانده", value: fa(total - totalWd), tone: "bg-surface border border-line text-ink", sub: total - totalWd >= 0 ? "موجودی سرمایه" : "کسری بودجه" }
  ];

  return (
    <div>
      <PageHead icon="🤝" title="سهام‌داران" sub="سرمایه، واریز و برداشت هر شریک">
        {canEdit && <>
          <Btn onClick={() => openDep()} className="!bg-green hover:!bg-green/90">💰 واریز</Btn>
          <Btn variant="danger" onClick={() => openWd()}>💸 برداشت</Btn>
          <Btn variant="soft" onClick={() => setForm({ name: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" })}>➕ سهام‌دار</Btn>
        </>}
      </PageHead>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {kpis.map((k, i) => (
          <div key={i} className={cx("rounded-2xl p-4 animate-fadeUp", k.tone)} style={{ animationDelay: `${i * 40}ms` }}>
            <div className="text-[11px] font-bold opacity-80 mb-1.5">{k.label}</div>
            <div className="text-[19px] font-black leading-tight">{k.value}</div>
            <div className="text-[10px] font-bold opacity-70 mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      <Card title="سهام‌داران" delay={80}>
        {rows.length === 0 ? (
          <Empty icon="🤝" title="شریکی ثبت نشده" sub="ابتدا یک سهام‌دار با سرمایهٔ اولیه ثبت کنید" action={canEdit && <Btn onClick={() => setForm({ name: "", amount: 0, currency: "AFN", dateJ: jStr(), note: "" })}>➕ ثبت شریک</Btn>} />
        ) : (
          <ul>
            {rows.map((s: any, i: number) => {
              const bal = (s.amount || 0) - wdOf(s.id);
              return (
                <li key={s.id} className="row-line">
                  <div className="flex items-center gap-2">
                    <button onClick={() => setOpen(open === s.id ? null : s.id)} className="flex-1 flex items-center gap-3 py-3.5 min-w-0">
                      <span className="w-10 h-10 rounded-xl grid place-items-center font-black text-white text-sm shrink-0" style={{ background: CHART[i % CHART.length] }}>{s.name?.[0]}</span>
                      <div className="flex-1 min-w-0 text-right">
                        <div className="font-bold text-ink text-[14px] truncate">{s.name}</div>
                        <div className="text-[11px] text-mute">مانده: {fa(bal)} • {jFa(s.dateJ)}</div>
                      </div>
                      <div className="text-left shrink-0">
                        <div className="font-black text-ink text-[13px]">{money(s.amount, s.currency)}</div>
                        <Badge tone="gold">{pct(total ? (s.amount / total) * 100 : 0)}</Badge>
                      </div>
                      <span className="text-mute text-[10px]">{open === s.id ? "▲" : "▼"}</span>
                    </button>
                    <ActionsMenu items={canEdit ? [
                      { icon: "💰", label: "واریز به این حساب", onClick: () => openDep(s.id) },
                      { icon: "💸", label: "برداشت از این حساب", onClick: () => openWd(s.id) },
                      { icon: "✏️", label: "ویرایش سهام‌دار", onClick: () => setForm({ ...s }) },
                      { icon: "🗑️", label: "حذف سهام‌دار", tone: "danger", onClick: () => app.commit([{ t: "del", c: "shareholders", id: s.id }], "🗑️ حذف شد") }
                    ] : []} />
                  </div>
                  <Expander open={open === s.id}>
                    <div className="pb-4 pr-13 space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-raise p-3"><div className="text-[10px] text-mute font-bold mb-1">سرمایه</div><div className="text-[13px] font-black text-ink">{fa(s.amount || 0)}</div></div>
                        <div className="rounded-xl bg-green/10 p-3"><div className="text-[10px] text-green font-bold mb-1">واریزی</div><div className="text-[13px] font-black text-green">{fa(depOf(s.id))}</div></div>
                        <div className="rounded-xl bg-red/10 p-3"><div className="text-[10px] text-red font-bold mb-1">برداشت</div><div className="text-[13px] font-black text-red">{fa(wdOf(s.id))}</div></div>
                      </div>
                      <div className="text-[12px] text-mute">سهم از کل: {pct(total ? (s.amount / total) * 100 : 0)} • تاریخ ثبت: {jFa(s.dateJ)}</div>
                      {s.note && <div className="text-[12px] text-mute">📝 {s.note}</div>}
                      {canEdit && (
                        <div className="flex flex-wrap gap-2">
                          <Btn size="sm" onClick={() => openDep(s.id)} className="!bg-green hover:!bg-green/90">💰 واریز</Btn>
                          <Btn size="sm" variant="danger" onClick={() => openWd(s.id)}>💸 برداشت</Btn>
                        </div>
                      )}
                    </div>
                  </Expander>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card title="فهرست واریز و برداشت" className="mt-4" delay={140} action={<Badge tone="mute">{fa(ledger.length)} مورد</Badge>}>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <SearchBox value={q} onChange={setQ} placeholder="جستجوی نام یا شرح…" />
          <Chip active={filter === "all"} onClick={() => setFilter("all")}>همه</Chip>
          <Chip active={filter === "in"} onClick={() => setFilter("in")}>↑ واریز</Chip>
          <Chip active={filter === "out"} onClick={() => setFilter("out")}>↓ برداشت</Chip>
        </div>
        {ledger.length === 0 ? (
          <Empty icon="💳" title="تراکنشی ثبت نشده" sub="با دکمه‌های واریز یا برداشت شروع کنید" />
        ) : (
          <ul>
            {ledger.map((x: any) => (
              <li key={x._src + x.id} className="row-line flex items-center gap-2">
                <span className={cx("w-9 h-9 rounded-xl grid place-items-center text-[13px] shrink-0", x._kind === "in" ? "bg-green/10 text-green" : "bg-red/10 text-red")}>{x._kind === "in" ? "↑" : "↓"}</span>
                <div className="flex-1 min-w-0 py-3.5">
                  <div className="font-bold text-ink text-[13px] truncate">{x.title}</div>
                  <div className="text-[11px] text-mute truncate">{x.shareholderName ? `حساب ${x.shareholderName} • ` : ""}{jFa(x.dateJ)}</div>
                </div>
                <span className={cx("font-black text-[13px] shrink-0", x._kind === "in" ? "text-green" : "text-red")}>{x._kind === "in" ? "+" : "−"} {money(x.amount, x.currency)}</span>
                <ActionsMenu items={canEdit ? [{ icon: "🗑️", label: x._kind === "in" ? "حذف واریز" : "حذف برداشت", tone: "danger", onClick: () => delLedger(x) }] : []} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "ویرایش سهام‌دار" : "سهام‌دار جدید"}>
        {form && <div className="space-y-4">
          <Input label="نام *" value={form.name} onChange={(v: string) => setForm({ ...form, name: v })} placeholder="نام شریک" />
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="سرمایه اولیه *" value={form.amount} onChange={(v: number) => setForm({ ...form, amount: v })} suffix={form.currency} />
            <Sel label="ارز" value={form.currency} onChange={(v: string) => setForm({ ...form, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <JDateInput label="تاریخ" value={form.dateJ} onChange={(v: string) => setForm({ ...form, dateJ: v })} />
          <Input label="یادداشت" value={form.note} onChange={(v: string) => setForm({ ...form, note: v })} />
          <Btn onClick={save} className="w-full" size="lg">✅ ثبت</Btn>
        </div>}
      </Modal>

      <Modal open={!!dep} onClose={() => setDep(null)} title="💰 واریز به حساب سهام‌دار">
        {dep && <div className="space-y-4">
          <Sel label="به حساب کدام سهام‌دار؟ *" value={dep.shareholder} onChange={(v: string) => setDep({ ...dep, shareholder: v })} options={[{ v: "", l: "— انتخاب کنید —" }, ...rows.map((s: any) => ({ v: s.id, l: s.name }))]} />
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="مبلغ واریز *" value={dep.amount} onChange={(v: number) => setDep({ ...dep, amount: v })} suffix={dep.currency} />
            <Sel label="ارز" value={dep.currency} onChange={(v: string) => setDep({ ...dep, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <Input label="بابت" value={dep.title} onChange={(v: string) => setDep({ ...dep, title: v })} placeholder="افزایش سرمایه" />
          <JDateInput label="تاریخ" value={dep.dateJ} onChange={(v: string) => setDep({ ...dep, dateJ: v })} />
          <Input label="یادداشت" value={dep.note} onChange={(v: string) => setDep({ ...dep, note: v })} placeholder="اختیاری" />
          {depSh && dep.amount > 0 && (
            <div className="rounded-2xl bg-green/10 border border-green/25 p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[13px]"><span className="text-mute font-bold">سرمایه فعلی {depSh.name}</span><span className="font-black text-ink">{money(depSh.amount || 0, dep.currency)}</span></div>
              <div className="flex items-center justify-between text-[13px]"><span className="text-mute font-bold">سرمایه پس از واریز</span><span className="font-black text-green">{money((depSh.amount || 0) + dep.amount, dep.currency)}</span></div>
            </div>
          )}
          <Btn onClick={saveDep} className="w-full !bg-green hover:!bg-green/90" size="lg">✅ ثبت واریز</Btn>
        </div>}
      </Modal>

      <Modal open={!!wd} onClose={() => setWd(null)} title="💸 برداشت از حساب سهام‌دار">
        {wd && <div className="space-y-4">
          <Sel label="از حساب کدام سهام‌دار؟ *" value={wd.shareholder} onChange={(v: string) => setWd({ ...wd, shareholder: v })} options={[{ v: "", l: "— انتخاب کنید —" }, ...rows.map((s: any) => ({ v: s.id, l: s.name }))]} />
          <Input label="بابت چه چیزی؟ *" value={wd.title} onChange={(v: string) => setWd({ ...wd, title: v })} placeholder="مثلاً خرید مواد" />
          <div className="grid grid-cols-2 gap-3">
            <NumInput label="مبلغ *" value={wd.amount} onChange={(v: number) => setWd({ ...wd, amount: v })} suffix={wd.currency} />
            <Sel label="ارز" value={wd.currency} onChange={(v: string) => setWd({ ...wd, currency: v })} options={CURRENCIES.map(c => ({ v: c, l: c }))} />
          </div>
          <JDateInput label="تاریخ" value={wd.dateJ} onChange={(v: string) => setWd({ ...wd, dateJ: v })} />
          <Input label="یادداشت" value={wd.note} onChange={(v: string) => setWd({ ...wd, note: v })} />
          {wdSh &&
