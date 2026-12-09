"use client";
import React, { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, where, setDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "@/lib/store";
import { TABS, fa, inviteCode } from "@/lib/utils";
import { PageHead, Card, Btn, Input, Sel, Toggle, Chip, Empty, Expander, Badge, Stat, Modal, cx } from "@/lib/ui";

const ALL = TABS.map(t => t.key);
export default function Access() {
  const app = useApp();
  const [grants, setGrants] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [openG, setOpenG] = useState<string | null>(null);
  const [openU, setOpenU] = useState<string | null>(null);
  const [biz, setBiz] = useState("");
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [f, setF] = useState<any>({ label: "", tabs: ["accounts", "warehouse"], canEdit: true, days: "7", maxUses: 0 });

  useEffect(() => {
    if (!app.isOwner && !app.isSuper) return;
    const un: any[] = [];
    if (app.isSuper) un.push(onSnapshot(collection(db, "users"), s => setAllUsers(s.docs.map(d => ({ id: d.id, ...d.data() }))), () => {}));
    if (app.isOwner && app.ws) {
      un.push(onSnapshot(query(collection(db, "users"), where("workspace", "==", app.ws)), s => setMembers(s.docs.map(d => ({ id: d.id, ...d.data() }))), () => {}));
      un.push(onSnapshot(query(collection(db, "grants"), where("workspace", "==", app.ws)), s => setGrants(s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => b.createdAt - a.createdAt)), () => {}));
    }
    return () => un.forEach(u => u());
  }, [app.isOwner, app.isSuper, app.ws]);
  useEffect(() => setBiz(app.settings?.businessName || ""), [app.settings?.businessName]);
  if (!app.isOwner && !app.isSuper) return <Empty icon="🔒" title="فقط مالک به این بخش دسترسی دارد" />;

  const appLink = typeof window !== "undefined" ? location.origin : "";
  const link = (code: string) => `${location.origin}/login?invite=${code}`;
  const copy = async (t: string) => { await navigator.clipboard.writeText(t); app.toast("📋 کپی شد"); };
  const expired = (g: any) => g.expiresAt !== 0 && g.expiresAt < Date.now();
  const createGrant = async () => {
    if (!f.tabs.length) return app.toast("حداقل یک تب انتخاب کنید", "err");
    const code = inviteCode();
    await setDoc(doc(db, "grants", code), { code, label: f.label || "بدون نام", workspace: app.ws, tabs: f.tabs, canEdit: f.canEdit, expiresAt: f.days === "0" ? 0 : Date.now() + Number(f.days) * 86400000, maxUses: Number(f.maxUses) || 0, uses: 0, active: true, createdAt: Date.now() });
    setOpenG(code); await copy(link(code));
  };
  const approve = async (u: any) => { await updateDoc(doc(db, "users", u.id), { role: "owner", workspace: u.email, tabs: ALL, canEdit: true, active: true, approvedAt: Date.now() }); app.toast(`✅ ${u.name} تأیید شد — مالک فضای خودش شد`); };
  const reject = async (u: any) => { await updateDoc(doc(db, "users", u.id), { role: "rejected", tabs: [], canEdit: false }); app.toast("⛔ درخواست رد شد", "info"); };
  const patch = async (u: any, d: any, msg: string) => { await updateDoc(doc(db, "users", u.id), d); app.toast(msg, "info"); };
  const toggleTab = async (u: any, key: string) => { const tabs = u.tabs?.includes(key) ? u.tabs.filter((t: string) => t !== key) : [...(u.tabs || []), key]; await updateDoc(doc(db, "users", u.id), { tabs }); app.toast("🔐 دسترسی زنده به‌روز شد", "info"); };
  const pending = allUsers.filter(u => u.role === "pending");
  const myMembers = members.filter(u => u.role === "member");
  const activeGrants = grants.filter(g => g.active && !expired(g));

  return (
    <div>
      <PageHead icon="🔐" title="مدیریت دسترسی" sub={app.isSuper ? "شما مدیر کل هستید: ورود کاربران را تأیید کنید و برای تیم خودتان لینک محدود بسازید" : "برای تیم خودتان لینک بسازید و تعیین کنید هر شخص کدام تب‌ها را ببیند"} />
      <div className="grid grid-cols-3 gap-4 mb-6">
        {app.isSuper && <Stat icon="⏳" label="درخواست‌های ورود" value={fa(pending.length)} hue="#F59E0B" />}
        <Stat icon="👥" label="تیم من" value={fa(myMembers.filter(u => u.active !== false).length)} hue="#2F9E44" delay={70} />
        <Stat icon="🔗" label="لینک‌های فعال" value={fa(activeGrants.length)} hue="#3E63DD" delay={140} />
      </div>

      <Card title="🔗 لینک خود برنامه را بفرستید" className="mb-4" delay={120}>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[220px]"><Input label="لینک برنامه" value={appLink} onChange={() => {}} /></div>
          <Btn onClick={() => copy(appLink)}>📋 کپی لینک</Btn>
        </div>
        <p className="mt-2 text-[11px] text-mute font-bold leading-6">هر کس این لینک را باز کند و با جیمیل وارد شود، درخواستش برای شما می‌آید و پس از تأیید، مالک فضای خودش می‌شود. برای دسترسی محدود به داده‌های خودتان، از «ساخت لینک دعوت» پایین استفاده کنید.</p>
      </Card>

      {app.isSuper && (
        <Card title="📨 درخواست‌های ورود به برنامه" className="mb-4" delay={160} action={<Badge tone={app.emailOn ? "green" : "gold"}>{app.emailOn ? "📧 ایمیل فعال" : "📧 ایمیل غیرفعال"}</Badge>}>
          {!app.emailOn && <p className="mb-4 rounded-xl border border-amber/40 bg-amber/10 p-3 text-[11px] font-bold text-ink leading-6">برای ارسال ایمیل درخواست: در <b dir="ltr">web3forms.com</b> جیمیل خود را وارد کنید، Access Key بگیرید و در <b dir="ltr">lib/firebase.ts</b> داخل گیومهٔ <b dir="ltr">WEB3FORMS_KEY</b> بگذارید.</p>}
          {pending.length === 0 ? <Empty icon="📭" title="درخواستی در انتظار نیست" /> : (
            <ul>{pending.map(u => (
              <li key={u.id} className="row-line flex flex-wrap items-center gap-3 py-3 text-sm">
                <div className="w-9 h-9 rounded-full bg-amber/15 grid place-items-center">⏳</div>
                <div className="flex-1 min-w-0"><div className="font-black text-ink truncate">{u.name}</div><div className="text-[10px] text-mute font-bold truncate" dir="ltr">{u.email}</div></div>
                <Btn onClick={() => approve(u)}>✅ تأیید (مالک شود)</Btn><Btn variant="danger" onClick={() => reject(u)}>⛔ رد</Btn>
              </li>))}</ul>
          )}
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="🔗 ساخت لینک دعوت برای تیم من" delay={200}>
          <div className="space-y-4">
            <Input label="نام شخص" value={f.label} onChange={(v: string) => setF({ ...f, label: v })} placeholder="مثلاً: حسابدار کریمی" />
            <div><span className="block text-xs font-bold text-mute mb-2">کدام تب‌ها؟ ({fa(f.tabs.length)} از ۷)</span><div className="flex flex-wrap gap-2">{TABS.map(t => <Chip key={t.key} active={f.tabs.includes(t.key)} onClick={() => setF({ ...f, tabs: f.tabs.includes(t.key) ? f.tabs.filter((x: string) => x !== t.key) : [...f.tabs, t.key] })}>{t.icon} {t.label}</Chip>)}</div></div>
            <div className="grid grid-cols-2 gap-3">
              <Sel label="اعتبار لینک" value={f.days} onChange={(v: string) => setF({ ...f, days: v })} options={[{ v: "1", l: "۱ روز" }, { v: "7", l: "۷ روز" }, { v: "30", l: "۳۰ روز" }, { v: "0", l: "بدون انقضا ♾️" }]} />
              <Sel label="تعداد استفاده" value={String(f.maxUses)} onChange={(v: string) => setF({ ...f, maxUses: v })} options={[{ v: "0", l: "نامحدود" }, { v: "1", l: "۱ نفر" }, { v: "5", l: "۵ نفر" }, { v: "20", l: "۲۰ نفر" }]} />
            </div>
            <Toggle checked={f.canEdit} onChange={(v: boolean) => setF({ ...f, canEdit: v })} label={f.canEdit ? "✏️ اجازه ثبت/ویرایش/حذف" : "👁 فقط مشاهده"} />
            <Btn onClick={createGrant} className="w-full">🔗 ساخت لینک و کپی</Btn>
            <p className="text-[11px] text-mute font-bold leading-6">این لینک، شخص را به فضای کاری خودتان وصل می‌کند و همان داده‌های شما را در حد تب‌های انتخابی می‌بیند.</p>
          </div>
        </Card>
        <Card title="👥 تیم من" delay={240}>
          {myMembers.length === 0 ? <Empty icon="👥" title="هنوز همکاری ندارید" sub="لینک دعوت بسازید و بفرستید" /> : (
            <ul>{myMembers.map(u => (
              <li key={u.id} className="row-line">
                <button onClick={() => setOpenU(openU === u.id ? null : u.id)} className="w-full flex items-center gap-3 py-3 text-sm">
                  <div className="w-9 h-9 rounded-full bg-gold/15 grid place-items-center">👤</div>
                  <div className="flex-1 min-w-0 text-right"><div className="font-black text-ink truncate">{u.name}</div><div className="text-[10px] text-mute font-bold truncate" dir="ltr">{u.email}</div></div>
                  {u.active === false ? <Badge tone="red">🚫 مسدود</Badge> : <Badge tone="green">{fa(u.tabs?.length || 0)} تب</Badge>}
                  {!u.canEdit && <Badge tone="blue">👁</Badge>}<span className="text-mute text-xs">{openU === u.id ? "▲" : "▼"}</span>
                </button>
                <Expander open={openU === u.id}>
                  <div className="pb-4 pr-12 space-y-3">
                    <div className="flex flex-wrap gap-1.5">{TABS.map(t => <Chip key={t.key} active={u.tabs?.includes(t.key)} onClick={() => toggleTab(u, t.key)}>{t.icon} {t.label}</Chip>)}</div>
                    <div className="flex flex-wrap items-center gap-4">
                      <Toggle checked={!!u.canEdit} onChange={(v: boolean) => patch(u, { canEdit: v }, v ? "✏️ اجازه ویرایش داده شد" : "👁 فقط مشاهده شد")} label="اجازه ویرایش" />
                      <Toggle checked={u.active !== false} onChange={(v: boolean) => patch(u, { active: v }, v ? "✅ فعال شد" : "🚫 مسدود شد")} label="فعال" />
                      <Btn variant="danger" onClick={async () => { await deleteDoc(doc(db, "users", u.id)); app.toast("🗑️ دسترسی لغو شد"); }}>🗑️ لغو دسترسی</Btn>
                    </div>
                  </div>
                </Expander>
              </li>))}</ul>
          )}
        </Card>
      </div>

      <Card title="🔗 لینک‌های دعوت من" className="mt-4" delay={300}>
        {grants.length === 0 ? <Empty icon="🔗" title="لینکی ساخته نشده" /> : (
          <ul>{grants.map(g => (
            <li key={g.id} className="row-line">
              <div className="flex items-center gap-3 py-3 text-sm">
                <span className="text-lg">🔗</span>
                <button onClick={() => setOpenG(openG === g.id ? null : g.id)} className="flex-1 min-w-0 text-right"><div className="font-black text-ink">{g.label}</div><div className="text-[10px] text-mute font-bold">{fa(g.tabs?.length || 0)} تب • استفاده: {fa(g.uses || 0)}{g.maxUses ? ` از ${fa(g.maxUses)}` : ""} • {g.expiresAt === 0 ? "بدون انقضا" : expired(g) ? "منقضی ⛔" : `${fa(Math.ceil((g.expiresAt - Date.now()) / 86400000))} روز اعتبار`}</div></button>
                {!g.active ? <Badge tone="mute">غیرفعال</Badge> : expired(g) ? <Badge tone="red">منقضی</Badge> : <Badge tone="green">فعال ✅</Badge>}
                <Btn variant="soft" onClick={() => copy(link(g.code))}>📋 کپی</Btn><span className="text-mute text-xs">{openG === g.id ? "▲" : "▼"}</span>
              </div>
              <Expander open={openG === g.id}>
                <div className="pb-4 pr-9 space-y-3">
                  <div className="rounded-xl bg-raise border border-line px-3 py-2 text-[11px] font-bold text-mute break-all" dir="ltr">{link(g.code)}</div>
                  <div className="flex flex-wrap gap-1.5">{TABS.map(t => <span key={t.key} className={cx("text-[11px] font-bold rounded-full px-2.5 py-1 border", g.tabs?.includes(t.key) ? "border-green/40 text-green bg-green/10" : "border-line text-mute/50 line-through")}>{t.icon} {t.label}</span>)}</div>
                  <div className="flex flex-wrap items-center gap-4">
                    <Badge tone={g.canEdit ? "green" : "blue"}>{g.canEdit ? "✏️ ویرایش مجاز" : "👁 فقط مشاهده"}</Badge>
                    <Toggle checked={g.active} onChange={async (v: boolean) => { await updateDoc(doc(db, "grants", g.id), { active: v }); app.toast(v ? "✅ لینک فعال شد" : "⛔ لینک غیرفعال شد", "info"); }} label="فعال" />
                    <Btn variant="danger" onClick={async () => { await deleteDoc(doc(db, "grants", g.id)); app.toast("🗑️ لینک حذف شد"); }}>🗑️ حذف</Btn>
                  </div>
                </div>
              </Expander>
            </li>))}</ul>
        )}
      </Card>

      {app.isSuper && (
        <Card title="👑 همه کاربران برنامه" className="mt-4" delay={340}>
          <ul>{allUsers.map(u => (
            <li key={u.id} className="row-line flex flex-wrap items-center gap-3 py-3 text-sm">
              <div className="flex-1 min-w-0"><div className="font-black text-ink truncate">{u.name}</div><div className="text-[10px] text-mute font-bold truncate" dir="ltr">{u.email}</div></div>
              <Badge tone={u.role === "owner" ? "gold" : u.role === "member" ? "green" : u.role === "rejected" ? "red" : "mute"}>{u.role === "owner" ? "👑 مالک" : u.role === "member" ? "✏️ همکار" : u.role === "rejected" ? "⛔ رد شده" : "⏳ در انتظار"}</Badge>
              {u.role === "pending" && <Btn onClick={() => approve(u)}>✅ تأیید</Btn>}
              {u.role === "member" && <Btn variant="soft" onClick={() => patch(u, { active: u.active === false }, u.active === false ? "✅ فعال شد" : "🚫 مسدود شد")}>{u.active === false ? "✅ فعال‌سازی" : "🚫 مسدود"}</Btn>}
            </li>))}</ul>
        </Card>
      )}

      <Card title="🏢 نام کسب‌وکار من" className="mt-4" delay={380}>
        <div className="flex items-end gap-2"><div className="flex-1"><Input label="نام" value={biz} onChange={setBiz} placeholder="شرکت گچساران بادغیس" /></div><Btn onClick={async () => { await setDoc(doc(db, "workspaces", app.ws, "meta", "settings"), { businessName: biz }, { merge: true }); app.toast("✅ نام ذخیره شد"); }}>✅ ذخیره</Btn></div>
      </Card>

      <Card title="🗑️ پاک کردن داده‌ها" className="mt-4" delay={420}>
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex-1 text-xs text-mute font-bold leading-6">همهٔ رکوردهای این فضای کاری (مشتریان، گدام، روزنامچه، فاکتور، سهام، مصارف، قرض‌ها) حذف می‌شود. تا چند ثانیه با دکمهٔ «بازگردانی» قابل برگشت است.</p>
          <Btn variant="danger" onClick={() => setConfirmWipe(true)}>🗑️ پاک کردن همه داده‌ها</Btn>
        </div>
      </Card>
      <Modal open={confirmWipe} onClose={() => setConfirmWipe(false)} title="⚠️ تأیید حذف همه داده‌ها">
        <p className="text-sm font-bold text-ink leading-7">همهٔ داده‌های این فضای کاری حذف می‌شود. مطمئن هستید؟</p>
        <div className="mt-4 flex gap-2"><Btn variant="danger" className="flex-1" onClick={async () => { setConfirmWipe(false); await app.wipeAll(); }}>بله، همه را پاک کن</Btn><Btn variant="ghost" onClick={() => setConfirmWipe(false)}>انصراف</Btn></div>
      </Modal>
    </div>
  );
}
