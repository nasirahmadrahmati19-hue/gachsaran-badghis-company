"use client";
import React, { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, orderBy, setDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "@/lib/store";
import { TABS, fa, nid, inviteCode, jFa } from "@/lib/utils";
import { PageHead, Card, Btn, Input, Sel, Toggle, Chip, Empty, Expander, Badge, Stat, IconBtn, cx } from "@/lib/ui";

export default function Access() {
  const app = useApp();
  const [grants, setGrants] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [openG, setOpenG] = useState<string | null>(null);
  const [openU, setOpenU] = useState<string | null>(null);
  const [biz, setBiz] = useState("");
  const [f, setF] = useState<any>({ label: "", tabs: ["accounts", "warehouse"], canEdit: true, days: "7", maxUses: 0 });

  useEffect(() => {
    if (!app.isOwner) return;
    const u1 = onSnapshot(query(collection(db, "grants"), orderBy("createdAt", "desc")), s => setGrants(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    const u2 = onSnapshot(collection(db, "users"), s => setUsers(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    return () => { u1(); u2(); };
  }, [app.isOwner]);
  useEffect(() => setBiz(app.settings?.businessName || ""), [app.settings?.businessName]);

  if (!app.isOwner) return <Empty icon="🔒" title="فقط مالک برنامه به این بخش دسترسی دارد" />;

  const link = (code: string) => `${location.origin}/login?invite=${code}`;
  const copy = async (code: string) => { await navigator.clipboard.writeText(link(code)); app.toast("📋 لینک دعوت کپی شد — برای شخص بفرستید"); };
  const expired = (g: any) => g.expiresAt !== 0 && g.expiresAt < Date.now();

  const createGrant = async () => {
    if (!f.tabs.length) return app.toast("حداقل یک تب انتخاب کنید", "err");
    const code = inviteCode();
    await setDoc(doc(db, "grants", code), {
      code, label: f.label || "بدون نام", tabs: f.tabs, canEdit: f.canEdit,
      expiresAt: f.days === "0" ? 0 : Date.now() + Number(f.days) * 86400000,
      maxUses: Number(f.maxUses) || 0, uses: 0, active: true, createdAt: Date.now()
    });
    app.toast("🔗 لینک دعوت ساخته شد");
    setOpenG(code);
    await copy(code);
  };

  const setUserTabs = async (u: any, key: string) => {
    const tabs = u.tabs?.includes(key) ? u.tabs.filter((t: string) => t !== key) : [...(u.tabs || []), key];
    await updateDoc(doc(db, "users", u.id), { tabs, role: tabs.length ? "member" : "pending" });
    app.toast("🔐 دسترسی به‌روز شد — زنده روی دستگاه کاربر اعمال می‌شود", "info");
  };
  const patchUser = async (u: any, d: any, msg: string) => { await updateDoc(doc(db, "users", u.id), d); app.toast(msg, "info"); };

  const pending = users.filter(u => u.role === "pending");
  const members = users.filter(u => u.role === "member");
  const activeGrants = grants.filter(g => g.active && !expired(g));

  return (
    <div>
      <PageHead icon="🔐" title="مدیریت دسترسی" sub="لینک بدهید و تعیین کنید هر شخص کدام تب‌ها را ببیند — تغییرات زنده اعمال می‌شود" />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Stat icon="👥" label="همکاران فعال" value={fa(members.filter(u => u.active !== false).length)} hue="#2F9E44" />
        <Stat icon="🔗" label="لینک‌های فعال" value={fa(activeGrants.length)} hue="#3E63DD" delay={70} />
        <Stat icon="⏳" label="در انتظار تأیید" value={fa(pending.length)} hue="#F59E0B" delay={140} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="🔗 ساخت لینک دعوت جدید" delay={180}>
          <div className="space-y-4">
            <Input label="نام شخص (برای یادآوری)" value={f.label} onChange={(v: string) => setF({ ...f, label: v })} placeholder="مثلاً: حسابدار کریمی" />
            <div>
              <span className="block text-xs font-bold text-mute mb-2">اجازه استفاده از کدام تب‌ها؟ ({fa(f.tabs.length)} از ۷)</span>
              <div className="flex flex-wrap gap-2">
                {TABS.map(t => (
                  <Chip key={t.key} active={f.tabs.includes(t.key)} onClick={() => setF({ ...f, tabs: f.tabs.includes(t.key) ? f.tabs.filter((x: string) => x !== t.key) : [...f.tabs, t.key] })}>
                    {t.icon} {t.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Sel label="اعتبار لینک" value={f.days} onChange={(v: string) => setF({ ...f, days: v })} options={[{ v: "1", l: "۱ روز" }, { v: "7", l: "۷ روز" }, { v: "30", l: "۳۰ روز" }, { v: "0", l: "بدون انقضا ♾️" }]} />
              <Sel label="تعداد استفاده" value={String(f.maxUses)} onChange={(v: string) => setF({ ...f, maxUses: v })} options={[{ v: "0", l: "نامحدود" }, { v: "1", l: "۱ نفر" }, { v: "5", l: "۵ نفر" }, { v: "20", l: "۲۰ نفر" }]} />
            </div>
            <Toggle checked={f.canEdit} onChange={(v: boolean) => setF({ ...f, canEdit: v })} label={f.canEdit ? "✏️ بتواند ثبت/ویرایش/حذف کند" : "👁 فقط مشاهده (بدون تغییر)"} />
            <Btn onClick={createGrant} className="w-full">🔗 ساخت لینک و کپی</Btn>
          </div>
        </Card>

        <Card title="👥 کاربران برنامه" delay={240}>
          {users.filter(u => u.role !== "owner").length === 0 ? <Empty icon="👥" title="هنوز کاربری نیست" sub="لینک دعوت بسازید و بفرستید" /> : (
            <ul>
              {[...pending, ...members].map((u: any) => (
                <li key={u.id} className="row-line">
                  <button onClick={() => setOpenU(openU === u.id ? null : u.id)} className="w-full flex items-center gap-3 py-3 text-sm">
                    <div className="w-9 h-9 rounded-full bg-gold/15 grid place-items-center">👤</div>
                    <div className="flex-1 min-w-0 text-right">
                      <div className="font-black text-ink truncate">{u.name}</div>
                      <div className="text-[10px] text-mute font-bold truncate" dir="ltr">{u.email}</div>
                    </div>
                    {u.role === "pending" ? <Badge tone="gold">⏳ در انتظار</Badge> : u.active === false ? <Badge tone="red">🚫 مسدود</Badge> : <Badge tone="green">{fa(u.tabs?.length || 0)} تب</Badge>}
                    {!u.canEdit && u.role === "member" && <Badge tone="blue">👁</Badge>}
                    <span className="text-mute text-xs">{openU === u.id ? "▲" : "▼"}</span>
                  </button>
                  <Expander open={openU === u.id}>
                    <div className="pb-4 pr-12 space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {TABS.map(t => (
                          <Chip key={t.key} active={u.tabs?.includes(t.key)} onClick={() => setUserTabs(u, t.key)}>{t.icon} {t.label}</Chip>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <Toggle checked={!!u.canEdit} onChange={(v: boolean) => patchUser(u, { canEdit: v }, v ? "✏️ اجازه ویرایش داده شد" : "👁 فقط مشاهده شد")} label="اجازه ویرایش" />
                        <Toggle checked={u.active !== false} onChange={(v: boolean) => patchUser(u, { active: v }, v ? "✅ کاربر فعال شد" : "🚫 کاربر مسدود شد")} label="فعال" />
                        <Btn variant="danger" onClick={async () => { await deleteDoc(doc(db, "users", u.id)); app.toast("🗑️ دسترسی کاربر لغو شد"); }}>🗑️ لغو کامل دسترسی</Btn>
                      </div>
                      {u.role === "pending" && <p className="text-[11px] font-bold text-amber">⏳ برای فعال‌سازی، حداقل یک تب را روشن کنید.</p>}
                    </div>
                  </Expander>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="🔗 لینک‌های دعوت" className="mt-4" delay={300}>
        {grants.length === 0 ? <Empty icon="🔗" title="لینکی ساخته نشده" /> : (
          <ul>
            {grants.map((g: any) => (
              <li key={g.id} className="row-line">
                <div className="flex items-center gap-3 py-3 text-sm">
                  <span className="text-lg">🔗</span>
                  <button onClick={() => setOpenG(openG === g.id ? null : g.id)} className="flex-1 min-w-0 text-right">
                    <div className="font-black text-ink">{g.label}</div>
                    <div className="text-[10px] text-mute font-bold">{fa(g.tabs?.length || 0)} تب • استفاده: {fa(g.uses || 0)}{g.maxUses ? ` از ${fa(g.maxUses)}` : ""} • {g.expiresAt === 0 ? "بدون انقضا" : expired(g) ? "منقضی ⛔" : `اعتبار تا ${fa(Math.ceil((g.expiresAt - Date.now()) / 86400000))} روز دیگر`}</div>
                  </button>
                  {!g.active ? <Badge tone="mute">غیرفعال</Badge> : expired(g) ? <Badge tone="red">منقضی</Badge> : <Badge tone="green">فعال ✅</Badge>}
                  <Btn variant="soft" onClick={() => copy(g.code)}>📋 کپی لینک</Btn>
                  <span className="text-mute text-xs">{openG === g.id ? "▲" : "▼"}</span>
                </div>
                <Expander open={openG === g.id}>
                  <div className="pb-4 pr-9 space-y-3">
                    <div className="rounded-xl bg-raise border border-line px-3 py-2 text-[11px] font-bold text-mute break-all" dir="ltr">{link(g.code)}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {TABS.map(t => <span key={t.key} className={cx("text-[11px] font-bold rounded-full px-2.5 py-1 border", g.tabs?.includes(t.key) ? "border-green/40 text-green bg-green/10" : "border-line text-mute/50 line-through")}>{t.icon} {t.label}</span>)}
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <Badge tone={g.canEdit ? "green" : "blue"}>{g.canEdit ? "✏️ ویرایش مجاز" : "👁 فقط مشاهده"}</Badge>
                      <Toggle checked={g.active} onChange={async (v: boolean) => { await updateDoc(doc(db, "grants", g.id), { active: v }); app.toast(v ? "✅ لینک فعال شد" : "⛔ لینک غیرفعال شد", "info"); }} label="فعال" />
                      <Btn variant="danger" onClick={async () => { await deleteDoc(doc(db, "grants", g.id)); app.toast("🗑️ لینک حذف شد"); }}>🗑️ حذف لینک</Btn>
                    </div>
                  </div>
                </Expander>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="🏢 نام کسب‌وکار (در سربرگ فاکتور و منو نمایش داده می‌شود)" className="mt-4" delay={360}>
        <div className="flex items-end gap-2">
          <div className="flex-1"><Input label="نام برنامه / گدام" value={biz} onChange={setBiz} placeholder="گدام بوجی نورزاد" /></div>
          <Btn onClick={async () => { await setDoc(doc(db, "workspaces", (await import("@/lib/firebase")).WS, "meta", "settings"), { businessName: biz }, { merge: true }); app.toast("✅ نام ذخیره شد"); }}>✅ ذخیره</Btn>
        </div>
      </Card>
    </div>
  );
}
