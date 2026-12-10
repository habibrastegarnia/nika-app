"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, X, Save } from "lucide-react";

type UserItem = { id: string; fullName: string; phone: string; units?: { id: string; unitNumber: string }[] };
type ApiResult = { users?: UserItem[]; permissions?: string[]; error?: string };
const options = [
  ["approve_payments", "تأیید واریزی"],
  ["register_expense", "ثبت هزینه"],
  ["approve_expense_finance", "تأیید هزینه (مالی)"],
  ["approve_expense_chair", "تأیید نهایی هزینه"],
  ["manage_users", "مدیریت کاربران"],
  ["manage_units", "مدیریت واحدها"],
  ["charge_settings", "تنظیمات شارژ"],
  ["backup", "پشتیبان‌گیری"],
  ["view_reports", "گزارش‌ها"],
  ["manage_maintenance", "مدیریت تعمیرات"],
] as const;

export default function PermissionsManager() {
  const router = useRouter();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [target, setTarget] = useState<UserItem | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/users", { cache: "no-store" })
      .then(async (res) => { const data = await res.json() as ApiResult; if (!res.ok) throw new Error(data.error || "دریافت کاربران ناموفق بود"); if (active) setUsers(data.users || []); })
      .catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "خطا در دریافت کاربران"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function openUser(user: UserItem) {
    setTarget(user); setSelected([]); setError(""); setBusy(true);
    try {
      const res = await fetch("/api/permissions/" + encodeURIComponent(user.id), { cache: "no-store" });
      const data = await res.json() as ApiResult;
      if (!res.ok) throw new Error(data.error || "دریافت اختیارات ناموفق بود");
      setSelected(data.permissions || []);
    } catch (err) { setError(err instanceof Error ? err.message : "خطا در دریافت اختیارات"); }
    finally { setBusy(false); }
  }

  function toggle(key: string) { setSelected((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]); }

  async function save() {
    if (!target || busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/permissions/" + encodeURIComponent(target.id), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ permissions: selected }) });
      const data = await res.json() as ApiResult;
      if (!res.ok) throw new Error(data.error || "ذخیره اختیارات ناموفق بود");
      setTarget(null);
    } catch (err) { setError(err instanceof Error ? err.message : "خطا در ذخیره اختیارات"); }
    finally { setBusy(false); }
  }

  return (
    <section dir="rtl" style={{ padding: "18px 14px 110px", color: "#edf2ff" }}>
      <header style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <button type="button" onClick={() => router.push("/dashboard")} aria-label="بازگشت به داشبورد" style={iconButton}><ArrowRight size={19} /></button>
        <div><h1 style={{ margin: 0, fontSize: 21 }}>مدیریت اختیارات</h1><p style={{ margin: "5px 0 0", color: "#aab5ca", fontSize: 12 }}>انتخاب کاربر و تعیین دسترسی‌های سامانه</p></div>
      </header>
      {error && <p role="alert" style={{ padding: 11, borderRadius: 12, color: "#ffc0c8", background: "rgba(210,65,84,.13)", fontSize: 13 }}>{error}</p>}
      {loading ? <p style={{ textAlign: "center", padding: 30, color: "#aab5ca" }}>در حال دریافت کاربران...</p> : users.length === 0 ? <p style={emptyStyle}>کاربری برای نمایش وجود ندارد.</p> :
        <div style={{ display: "grid", gap: 10 }}>
          {users.map((user) => <button key={user.id} type="button" onClick={() => openUser(user)} style={userCard}>
            <span style={avatar}><ShieldCheck size={20} /></span>
            <span style={{ flex: 1, minWidth: 0, textAlign: "right" }}><strong style={{ display: "block", fontSize: 14 }}>{user.fullName}</strong><small style={{ display: "block", color: "#aab5ca", marginTop: 5 }}>{user.phone}{user.units?.length ? " · واحد " + user.units.map((unit) => unit.unitNumber).join("، ") : ""}</small></span>
            <span style={{ color: "#aab5ca", fontSize: 12 }}>ویرایش</span>
          </button>)}
        </div>
      }
      {target && <div style={backdrop} onClick={() => !busy && setTarget(null)}>
        <section role="dialog" aria-modal="true" aria-label={"اختیارات " + target.fullName} onClick={(event) => event.stopPropagation()} style={modal}>
          <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}><div><h2 style={{ margin: 0, fontSize: 17 }}>اختیارات کاربر</h2><p style={{ margin: "5px 0 0", color: "#aab5ca", fontSize: 12 }}>{target.fullName}</p></div><button type="button" onClick={() => setTarget(null)} disabled={busy} style={iconButton}><X size={18} /></button></header>
          {busy ? <p style={{ textAlign: "center", padding: 25 }}>در حال پردازش...</p> : <div style={{ display: "grid", gap: 5, marginTop: 18 }}>
            {options.map(([key, title]) => <label key={key} style={permissionRow}><input type="checkbox" checked={selected.includes(key)} onChange={() => toggle(key)} style={{ width: 18, height: 18, accentColor: "#7da6ff" }} /><span style={{ flex: 1 }}><strong style={{ display: "block", fontSize: 13 }}>{title}</strong><small style={{ color: "#8996ad", fontSize: 10 }}>{key}</small></span></label>)}
          </div>}
          <button type="button" onClick={save} disabled={busy} style={{ ...saveButton, opacity: busy ? .6 : 1 }}><Save size={17} />ذخیره اختیارات</button>
        </section>
      </div>}
    </section>
  );
}

const iconButton: React.CSSProperties = { width: 40, height: 40, borderRadius: 13, border: "1px solid rgba(255,255,255,.12)", background: "rgba(255,255,255,.07)", color: "#eaf0ff", display: "grid", placeItems: "center", cursor: "pointer", flexShrink: 0 };
const userCard: React.CSSProperties = { display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "13px 12px", borderRadius: 17, border: "1px solid rgba(255,255,255,.1)", background: "rgba(255,255,255,.055)", color: "inherit", cursor: "pointer", textAlign: "right" };
const avatar: React.CSSProperties = { width: 42, height: 42, borderRadius: 14, display: "grid", placeItems: "center", color: "#b9d0ff", background: "rgba(113,151,226,.17)", flexShrink: 0 };
const emptyStyle: React.CSSProperties = { padding: 24, textAlign: "center", color: "#aab5ca", borderRadius: 17, background: "rgba(255,255,255,.05)" };
const backdrop: React.CSSProperties = { position: "fixed", inset: 0, zIndex: 1000, background: "rgba(5,9,18,.76)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 };
const modal: React.CSSProperties = { width: "min(100%, 470px)", maxHeight: "88vh", overflowY: "auto", padding: 18, borderRadius: 22, border: "1px solid rgba(255,255,255,.14)", background: "#202a3b", color: "#edf2ff", boxShadow: "0 24px 80px rgba(0,0,0,.4)" };
const permissionRow: React.CSSProperties = { display: "flex", alignItems: "center", gap: 12, padding: "10px 11px", borderRadius: 12, background: "rgba(255,255,255,.045)", cursor: "pointer" };
const saveButton: React.CSSProperties = { width: "100%", marginTop: 17, minHeight: 46, border: 0, borderRadius: 13, background: "linear-gradient(135deg,#668fe0,#496dbb)", color: "white", fontFamily: "inherit", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 9, cursor: "pointer" };