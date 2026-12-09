"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Search, Plus, Pencil, UserRound, ShieldCheck, UserCheck, UserX, X, RefreshCw } from "lucide-react";

type UnitOption = { id: string; unitNumber: string };
type Relation = { unitId: string; unitNumber: string; labels: string[]; shareRatio?: number };
type UserItem = {
  id: string; fullName: string; phone: string; gender: string; isActive: boolean;
  isTest: boolean; relations: Relation[]; roles: string[];
};
type UserForm = {
  fullName: string; phone: string; gender: string; unitId: string; relation: string;
  roles: string[]; password: string; sharePercent: string;
};

const emptyForm: UserForm = {
  fullName: "", phone: "", gender: "", unitId: "", relation: "", roles: [],
  password: "", sharePercent: "100",
};
const roleLabels: Record<string, string> = {
  system_admin: "مدیر سامانه", chairman: "رئیس هیئت‌مدیره", board_chairman: "رئیس هیئت‌مدیره",
  board_member: "عضو هیئت‌مدیره", financial_manager: "مدیر مالی",
  executive_manager: "مدیر اجرایی", caretaker: "سرایدار", owner: "مالک", resident: "ساکن",
  "مدیر سامانه": "مدیر سامانه", "رئیس هیئت‌مدیره": "رئیس هیئت‌مدیره",
  "عضو هیئت‌مدیره": "عضو هیئت‌مدیره", "مدیر مالی": "مدیر مالی", "مدیر اجرایی": "مدیر اجرایی",
};
const managerialRoles = ["chairman", "board_member", "financial_manager", "executive_manager"];

export default function UsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<UserItem | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/users", { cache: "no-store" });
      const data = await response.json() as { users?: UserItem[]; units?: UnitOption[]; error?: string };
      if (!response.ok) throw new Error(data.error || "دریافت اطلاعات ناموفق بود");
      setUsers(data.users ?? []);
      setUnits(data.units ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => users.filter((user) => {
    const search = query.trim().toLocaleLowerCase();
    const text = [user.fullName, user.phone, ...user.relations.map((r) => r.unitNumber), ...user.roles.map((r) => roleLabels[r] ?? r)].join(" ").toLocaleLowerCase();
    return (!search || text.includes(search)) &&
      (filter === "all" || (filter === "active" ? user.isActive : !user.isActive));
  }), [users, query, filter]);

  const openCreate = () => {
    setSelected(null);
    setForm(emptyForm);
    setModal("create");
  };

  const openEdit = (user: UserItem) => {
    setSelected(user);
    setForm({ ...emptyForm, fullName: user.fullName, phone: user.phone, gender: user.gender });
    setModal("edit");
  };

  const toggleRole = (role: string) => {
    setForm((current) => ({
      ...current,
      roles: current.roles.includes(role) ? current.roles.filter((item) => item !== role) : [...current.roles, role],
    }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const creating = modal === "create";
      const response = await fetch(creating ? "/api/users" : `/api/users/${selected?.id}`, {
        method: creating ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(creating ? {
          fullName: form.fullName, phone: form.phone, gender: form.gender,
          unitId: form.unitId || null, relation: form.relation, roles: form.roles,
          password: form.password, sharePercent: Number(form.sharePercent),
        } : { fullName: form.fullName, phone: form.phone, gender: form.gender }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "ذخیره اطلاعات ناموفق بود");
      setModal(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ذخیره اطلاعات ناموفق بود");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (user: UserItem) => {
    const response = await fetch(`/api/users/${user.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !user.isActive }),
    });
    const data = await response.json() as { error?: string };
    if (!response.ok) {
      setError(data.error || "تغییر وضعیت کاربر ناموفق بود");
      return;
    }
    await load();
  };

  const activeCount = users.filter((user) => user.isActive).length;
  const inactiveCount = users.length - activeCount;

  return (
    <section className="users-page" dir="rtl">
      <header className="users-top">
        <div className="users-heading">
          <div className="users-heading-icon"><UserRound size={22} /></div>
          <div><h1>مدیریت کاربران</h1><p>اطلاعات کاربران، ارتباط با واحدها و نقش‌های مدیریتی</p></div>
        </div>
        <button className="users-primary" type="button" onClick={openCreate}><Plus size={18} /> ثبت کاربر</button>
      </header>

      <div className="users-stats">
        <button type="button" className={filter === "all" ? "users-stat selected" : "users-stat"} onClick={() => setFilter("all")}><small>همه کاربران</small><strong>{users.length.toLocaleString("fa-IR")}</strong></button>
        <button type="button" className={filter === "active" ? "users-stat selected" : "users-stat"} onClick={() => setFilter("active")}><small>کاربران فعال</small><strong>{activeCount.toLocaleString("fa-IR")}</strong></button>
        <button type="button" className={filter === "inactive" ? "users-stat selected" : "users-stat"} onClick={() => setFilter("inactive")}><small>کاربران غیرفعال</small><strong>{inactiveCount.toLocaleString("fa-IR")}</strong></button>
      </div>

      <div className="users-toolbar">
        <div className="users-search"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجوی نام، موبایل یا شماره واحد..." /></div>
        <button type="button" className="users-refresh" onClick={() => void load()} title="بروزرسانی"><RefreshCw size={17} /></button>
      </div>

      {error && !modal && <div className="users-error">{error}</div>}
      {loading ? <div className="users-empty">در حال دریافت فهرست کاربران...</div> :
        filtered.length === 0 ? <div className="users-empty">کاربری با این مشخصات پیدا نشد.</div> :
        <div className="users-list">
          {filtered.map((user) => {
            const firstRelation = user.relations[0];
            const relationLabel = user.relations.length
              ? user.relations.map((r) => r.labels.join("/")).join("، ")
              : (user.roles.includes("caretaker") ? "سرایدار" : "بدون واحد");
            const managerRole = user.roles.find((role) => managerialRoles.includes(role) || role === "system_admin" || roleLabels[role] === role);
            const roleLabel = managerRole ? (roleLabels[managerRole] ?? managerRole) : user.roles.includes("caretaker") ? "سرایدار" : "بدون نقش مدیریتی";
            return (
              <article className="user-card" key={user.id}>
                <div className="user-unit"><strong>{firstRelation?.unitNumber ?? "—"}</strong><small>{relationLabel}</small></div>
                <div className="user-avatar"><UserRound size={32} /></div>
                <div className="user-identity"><strong>{user.fullName}</strong><small dir="ltr">{user.phone}</small>{user.isTest && <em>حساب آزمایشی</em>}</div>
                <div className="user-badges"><span className="user-role">{roleLabel}</span><span className={user.isActive ? "user-status" : "user-status inactive"}>{user.isActive ? "فعال" : "غیرفعال"}</span></div>
                <div className="user-actions">
                  <button type="button" title="ویرایش اطلاعات" aria-label="ویرایش اطلاعات" onClick={() => openEdit(user)}><Pencil size={17} /></button>
                  <button type="button" title={user.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"} aria-label={user.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"} className={user.isActive ? "" : "activate"} onClick={() => void toggleActive(user)}>{user.isActive ? <UserX size={17} /> : <UserCheck size={17} />}</button>
                </div>
              </article>
            );
          })}
        </div>
      }

      {modal && (
        <div className="users-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <section className="users-modal" role="dialog" aria-modal="true">
            <div className="users-modal-head"><h2>{modal === "create" ? "ثبت کاربر جدید" : `ویرایش اطلاعات · ${selected?.fullName ?? ""}`}</h2><button type="button" onClick={() => setModal(null)} aria-label="بستن"><X size={19} /></button></div>
            <form onSubmit={submit}>
              <div className="users-form-grid">
                <label>نام و نام خانوادگی *<input required minLength={3} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
                <label>شماره موبایل *<input required inputMode="tel" pattern="09[0-9۰-۹]{9}" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
                <label>جنسیت<select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="">تعیین نشده</option><option value="male">آقا</option><option value="female">خانم</option></select></label>
                {modal === "create" && <>
                  <label>واحد<select disabled={form.roles.includes("caretaker")} value={form.unitId} onChange={(e) => setForm({ ...form, unitId: e.target.value, relation: e.target.value ? form.relation : "" })}><option value="">بدون واحد</option>{units.map((unit) => <option key={unit.id} value={unit.id}>واحد {unit.unitNumber}</option>)}</select></label>
                  <label>نوع ارتباط با واحد<select disabled={!form.unitId} value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })}><option value="">انتخاب کنید</option><option value="مالک">مالک</option><option value="ساکن">ساکن</option><option value="مالک/ساکن">مالک/ساکن</option></select></label>
                  {form.relation.includes("مالک") && <label>سهم مالکیت (درصد)<input type="number" min="1" max="100" value={form.sharePercent} onChange={(e) => setForm({ ...form, sharePercent: e.target.value })} /></label>}
                  {!form.unitId && <label>رمز ورود سرایدار *<input required={form.roles.includes("caretaker")} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="حداقل ۳ نویسه" /></label>}
                </>}
              </div>
              {modal === "create" && <>
                <fieldset className="users-role-group"><legend>نقش‌های مدیریتی</legend>
                  <div className="users-role-options">
                    <label><input type="checkbox" checked={form.roles.includes("chairman")} onChange={() => toggleRole("chairman")} /> رئیس هیئت‌مدیره</label>
                    <label><input type="checkbox" checked={form.roles.includes("board_member")} onChange={() => toggleRole("board_member")} /> عضو هیئت‌مدیره</label>
                    <label><input type="checkbox" checked={form.roles.includes("financial_manager")} onChange={() => toggleRole("financial_manager")} /> مدیر مالی</label>
                    <label><input type="checkbox" checked={form.roles.includes("executive_manager")} onChange={() => toggleRole("executive_manager")} /> مدیر اجرایی</label>
                    <label><input type="checkbox" checked={form.roles.includes("caretaker")} onChange={() => setForm((current) => ({ ...current, roles: current.roles.includes("caretaker") ? current.roles.filter((r) => r !== "caretaker") : ["caretaker"], unitId: current.roles.includes("caretaker") ? current.unitId : "", relation: "" }))} /> سرایدار (بدون واحد)</label>
                  </div>
                </fieldset>
                <p className="users-hint">ورود کاربران دارای واحد با شماره موبایل و شماره واحد انجام می‌شود؛ برای سرایدارِ بدون واحد، رمز جداگانه تعیین می‌شود.</p>
              </>}
              {error && <div className="users-error">{error}</div>}
              <div className="users-modal-actions"><button className="users-primary" disabled={saving} type="submit">{saving ? "در حال ذخیره..." : modal === "create" ? "ثبت کاربر" : "ذخیره تغییرات"}</button><button type="button" className="users-cancel" onClick={() => setModal(null)}>انصراف</button></div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
