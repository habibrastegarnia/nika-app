"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, UserPlus, Pencil, KeyRound, UserX, RefreshCw } from "lucide-react";

type UserRow = {
  id: string; isSelf: boolean; fullName: string; firstName: string | null; lastName: string | null;
  username: string; phone: string; gender: string | null; isActive: boolean;
  internalNote: string | null; roles: string[]; ownerships: string[]; residencies: string[];
};
const inputStyle: React.CSSProperties = { width: "100%", padding: "12px", borderRadius: 12, border: "1px solid #39465d", background: "#202a3b", color: "#fff", boxSizing: "border-box" };
const buttonStyle: React.CSSProperties = { border: 0, borderRadius: 11, padding: "10px 13px", cursor: "pointer", color: "#fff", background: "#5268a5", display: "inline-flex", alignItems: "center", gap: 7 };

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/users");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "دریافت کاربران ناموفق بود");
      setUsers(data.users);
    } catch (e) { setError(e instanceof Error ? e.message : "خطا در دریافت اطلاعات"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const response = await fetch("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ثبت کاربر ناموفق بود");
      setShowCreate(false); setMessage("کاربر ثبت شد. رمز اولیه: " + data.initialPassword);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "خطا"); }
    finally { setBusy(false); }
  }

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editing) return;
    setBusy(true); setError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    (payload as Record<string, unknown>).roles = form.getAll("roles").map(String);
    try {
      const response = await fetch("/api/users/" + editing.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ذخیره تغییرات ناموفق بود");
      setEditing(null); setMessage("اطلاعات کاربر ذخیره شد."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "خطا"); }
    finally { setBusy(false); }
  }

  async function resetPassword(user: UserRow) {
    const password = window.prompt("رمز عبور جدید را وارد کنید:");
    if (!password) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/users/" + user.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reset_password", password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "بازنشانی رمز ناموفق بود");
      setMessage("رمز عبور کاربر بازنشانی شد و نشست‌های قبلی او بسته شدند.");
    } catch (e) { setError(e instanceof Error ? e.message : "خطا"); }
    finally { setBusy(false); }
  }

  async function activate(user: UserRow) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/users/" + user.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "activate" }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "فعال‌سازی ناموفق بود");
      setMessage("حساب کاربر دوباره فعال شد."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "خطا"); }
    finally { setBusy(false); }
  }

  async function deactivate(user: UserRow) {
    if (!window.confirm("حساب «" + user.fullName + "» غیرفعال شود؟ سوابق او حفظ می‌شود.")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/users/" + user.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "deactivate" }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "غیرفعال‌سازی ناموفق بود");
      setMessage("حساب غیرفعال شد؛ سوابق حفظ شده‌اند."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "خطا"); }
    finally { setBusy(false); }
  }

  const field = (label: string, name: string, type = "text", required = true, defaultValue = "") => (
    <label style={{ display: "grid", gap: 6, color: "#c5cede", fontSize: 13 }}>{label}
      <input name={name} type={type} required={required} defaultValue={defaultValue} style={inputStyle} />
    </label>
  );

  return <main dir="rtl" style={{ minHeight: "100vh", padding: "22px 16px 100px", color: "#eef2fa", background: "#151d2b", maxWidth: 760, margin: "0 auto" }}>
    <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
      <button onClick={() => router.push("/dashboard")} style={{ ...buttonStyle, background: "transparent" }}><ArrowRight size={18}/> بازگشت</button>
      <h1 style={{ fontSize: 21, margin: 0 }}>مدیریت کاربران</h1>
      <button onClick={() => void load()} style={{ ...buttonStyle, padding: 10 }} aria-label="تازه‌سازی"><RefreshCw size={17}/></button>
    </header>

    {error && <p role="alert" style={{ background: "#542e3b", padding: 12, borderRadius: 10 }}>{error}</p>}
    {message && <p role="status" style={{ background: "#24483f", padding: 12, borderRadius: 10 }}>{message}</p>}
    <button onClick={() => { setEditing(null); setShowCreate(!showCreate); }} style={{ ...buttonStyle, marginBottom: 16 }}><UserPlus size={18}/> ثبت کاربر جدید</button>

    {showCreate && <form onSubmit={submitCreate} style={{ display: "grid", gap: 12, padding: 16, background: "#202a3b", borderRadius: 16, marginBottom: 18 }}>
      <h2 style={{ margin: 0, fontSize: 17 }}>کاربر جدید</h2>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>{field("نام", "firstName")}{field("نام خانوادگی", "lastName")}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>{field("شماره موبایل", "phone", "tel")}{field("نام کاربری (پیش‌فرض شماره واحد)", "username", "text", false)}</div>
      <label style={{ display: "grid", gap: 6, fontSize: 13 }}>جنسیت<select name="gender" required style={inputStyle}><option value="">انتخاب کنید</option><option value="male">آقا</option><option value="female">خانم</option></select></label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <label style={{ display: "grid", gap: 6, fontSize: 13 }}>نقش مدیریتی<select name="role" style={inputStyle}><option value="">بدون نقش مدیریتی</option><option value="board_member">عضو هیئت</option><option value="finance_manager">مدیر مالی</option><option value="executive_manager">مدیر اجرایی</option><option value="caretaker">سرایدار</option></select></label>
        {field("شماره واحد (اختیاری)", "unitNumber", "text", false)}
      </div>
      <label style={{ display: "grid", gap: 6, fontSize: 13 }}>ارتباط با واحد<select name="relation" style={inputStyle}><option value="">بدون ارتباط</option><option value="owner">مالک</option><option value="resident">ساکن</option><option value="both">مالک/ساکن</option></select></label>
      {field("سهم مالکیت (درصد، پیش‌فرض ۱۰۰)", "sharePercent", "number", false, "100")}
      {field("سهم مالکیت (درصد، پیش‌فرض ۱۰۰)", "sharePercent", "number", false, "100")}
      {field("رمز اولیه (خالی = شماره موبایل)", "initialPassword", "text", false)}
      <label style={{ display: "grid", gap: 6, fontSize: 13 }}>یادداشت داخلی<textarea name="internalNote" rows={2} style={inputStyle}/></label>
      <p style={{ color: "#aeb9ca", fontSize: 12, margin: 0 }}>رمز اولیه در صورت خالی بودن، شماره موبایل کاربر خواهد بود. برای ثبت کاربر بدون واحد، باید نقش مدیریتی تعیین شود.</p>
      <button disabled={busy} type="submit" style={buttonStyle}>{busy ? "در حال ثبت..." : "ثبت کاربر"}</button>
    </form>}

    {editing && <form key={editing.id} onSubmit={submitEdit} style={{ display: "grid", gap: 12, padding: 16, background: "#202a3b", borderRadius: 16, marginBottom: 18 }}>
      <h2 style={{ margin: 0, fontSize: 17 }}>ویرایش {editing.fullName}</h2>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>{field("نام", "firstName", "text", true, editing.firstName || "")}{field("نام خانوادگی", "lastName", "text", true, editing.lastName || "")}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>{field("نام کاربری", "username", "text", true, editing.username)}{field("شماره موبایل", "phone", "tel", true, editing.phone)}</div>
      <label style={{ display: "grid", gap: 6, fontSize: 13 }}>جنسیت<select name="gender" defaultValue={editing.gender || ""} style={inputStyle}><option value="male">آقا</option><option value="female">خانم</option></select></label>
      <fieldset style={{ border: "1px solid #39465d", borderRadius: 12, padding: 12 }}><legend style={{ color: "#c5cede", fontSize: 13 }}>نقش‌های مدیریتی</legend><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 13 }}>{[["board_member","عضو هیئت"],["finance_manager","مدیر مالی"],["executive_manager","مدیر اجرایی"],["caretaker","سرایدار"]].map(([value,label]) => <label key={value} style={{ display: "flex", gap: 7, alignItems: "center" }}><input type="checkbox" name="roles" value={value} defaultChecked={editing.roles.includes(value)} />{label}</label>)}</div></fieldset>
      <label style={{ display: "grid", gap: 6, fontSize: 13 }}>یادداشت داخلی<textarea name="internalNote" defaultValue={editing.internalNote || ""} rows={2} style={inputStyle}/></label>
      <div style={{ display: "flex", gap: 8 }}><button disabled={busy} type="submit" style={buttonStyle}>ذخیره تغییرات</button><button type="button" onClick={() => setEditing(null)} style={{ ...buttonStyle, background: "#414b5e" }}>انصراف</button></div>
    </form>}

    {loading ? <p>در حال دریافت کاربران...</p> : users.map(user => <article key={user.id} style={{ background: "#202a3b", borderRadius: 15, padding: 15, marginBottom: 10, opacity: user.isActive ? 1 : .58 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "start" }}>
        <div><strong>{user.fullName}</strong><div style={{ color: "#aeb9ca", fontSize: 12, marginTop: 5 }}>نام کاربری: {user.username} · {user.phone}</div>
          <div style={{ color: "#aeb9ca", fontSize: 12, marginTop: 5 }}>{user.roles.join("، ") || "کاربر عادی"}{user.isActive ? "" : " · غیرفعال"}</div>
          <div style={{ color: "#aeb9ca", fontSize: 12, marginTop: 4 }}>مالکیت: {user.ownerships.length} واحد · سکونت: {user.residencies.length} واحد</div>
        </div>
        {!user.isActive ? <button title="فعال‌سازی مجدد" onClick={() => void activate(user)} style={{ ...buttonStyle, padding: 9, background: "#356653" }}>فعال‌سازی</button> : <div style={{ display: "flex", gap: 6 }}>
          <button title="ویرایش" onClick={() => { setShowCreate(false); setEditing(user); }} style={{ ...buttonStyle, padding: 9 }}><Pencil size={16}/></button>
          {!user.isSelf && <><button title="بازنشانی رمز" onClick={() => void resetPassword(user)} style={{ ...buttonStyle, padding: 9, background: "#46536b" }}><KeyRound size={16}/></button>
          <button title="غیرفعال‌سازی" onClick={() => void deactivate(user)} style={{ ...buttonStyle, padding: 9, background: "#74404b" }}><UserX size={16}/></button></>}
        </div>}
      </div>
    </article>)}
  </main>;
}
