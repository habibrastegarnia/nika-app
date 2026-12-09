"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowRight, Save } from "lucide-react";

interface Unit { id: string; unitNumber: string; }
interface UserData {
  id: string;
  fullName: string;
  phone: string;
  gender?: string;
  roles?: string[];
  units?: Array<{ id: string; unitNumber: string }>;
  relations?: Array<{ unitId: string; unitNumber: string }>;
}
const ROLE_OPTIONS = [
  { value: "owner", label: "مالک" },
  { value: "resident", label: "ساکن" },
  { value: "chairman", label: "رئیس هیئت‌مدیره" },
  { value: "board_member", label: "عضو هیئت‌مدیره" },
  { value: "financial_manager", label: "مدیر مالی" },
  { value: "executive_manager", label: "مدیر اجرایی" },
  { value: "caretaker", label: "سرایدار" },
];

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;
  const [form, setForm] = useState({ fullName: "", phone: "", password: "", gender: "unspecified" });
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [unitsLoading, setUnitsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/users").then(async (res) => {
        const data = await res.json() as { units?: Unit[]; error?: string };
        if (!res.ok) throw new Error(data.error || "دریافت فهرست واحدها ناموفق بود");
        return Array.isArray(data.units) ? data.units : [];
      }),
      fetch(`/api/users/${userId}`).then(async (res) => {
        const data = await res.json() as { user?: UserData; error?: string };
        if (!res.ok || !data.user) throw new Error(data.error || "کاربر یافت نشد");
        return data.user;
      }),
    ]).then(([allUnits, user]) => {
      if (cancelled) return;
      setUnits(allUnits);
      setForm({
        fullName: user.fullName || "",
        phone: user.phone || "",
        password: "",
        gender: user.gender || "unspecified",
      });
      setSelectedRoles(Array.isArray(user.roles) ? user.roles : []);
      const userUnits = Array.isArray(user.units) ? user.units : (user.relations || []).map(x => ({ id: x.unitId, unitNumber: x.unitNumber }));
      setSelectedUnits(userUnits.map(x => x.id));
    }).catch((err: unknown) => {
      if (!cancelled) setError(err instanceof Error ? err.message : "خطا در دریافت اطلاعات کاربر");
    }).finally(() => {
      if (!cancelled) { setFetching(false); setUnitsLoading(false); }
    });
    return () => { cancelled = true; };
  }, [userId]);

  const toggleRole = (role: string) => {
    setSelectedRoles(prev => {
      const next = prev.includes(role) ? prev.filter(x => x !== role) : [...prev, role];
      if (!next.includes("owner") && !next.includes("resident")) setSelectedUnits([]);
      return next;
    });
  };
  const toggleUnit = (id: string) => setSelectedUnits(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const needsUnit = selectedRoles.some(x => x === "owner" || x === "resident");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    if (!selectedRoles.length) { setError("حداقل یک نقش انتخاب کنید"); return; }
    if (needsUnit && !selectedUnits.length) { setError("برای نقش مالک یا ساکن، حداقل یک واحد انتخاب کنید"); return; }
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        fullName: form.fullName,
        phone: form.phone,
        gender: form.gender,
        roles: selectedRoles,
        unitIds: selectedUnits,
      };
      if (form.password.trim()) body.password = form.password.trim();
      const res = await fetch(`/api/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) { setError(data.error || "خطا در ویرایش کاربر"); setLoading(false); return; }
      router.push("/users");
      router.refresh();
    } catch {
      setError("خطای شبکه. لطفاً دوباره تلاش کنید.");
      setLoading(false);
    }
  };

  const fieldStyle: React.CSSProperties = {
    width: "100%", background: "#202b40", border: "1px solid #ffffff18",
    borderRadius: 11, padding: 11, color: "#eef3fc", fontSize: 13, outline: "none",
  };
  const labelStyle: React.CSSProperties = { display: "block", fontSize: 12, color: "#b9c6dc", marginBottom: 6 };

  if (fetching) return <main className="phone" style={{ padding: 16, minHeight: "100vh" }}><p style={{ textAlign: "center", color: "#a9b4c8", padding: 40 }}>در حال بارگذاری اطلاعات کاربر...</p></main>;

  return (
    <main className="phone" style={{ padding: "16px 16px 100px", minHeight: "100vh" }}>
      <button type="button" onClick={() => router.push("/users")} style={{ display: "flex", alignItems: "center", gap: 8, background: "#30394b", border: "1px solid #ffffff18", color: "#dce5f7", borderRadius: 13, padding: "10px 14px", fontSize: 13, marginBottom: 20, cursor: "pointer" }}>
        <ArrowRight size={16} /> بازگشت به فهرست کاربران
      </button>
      <h1 style={{ fontSize: 20, margin: "0 0 6px" }}>ویرایش کاربر</h1>
      <p style={{ fontSize: 12, color: "#a9b4c8", margin: "0 0 20px" }}>اطلاعات کاربر را ویرایش کنید</p>
      <form onSubmit={handleSubmit}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div><label style={labelStyle}>نام کامل *</label><input required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} style={fieldStyle} /></div>
          <div><label style={labelStyle}>شماره موبایل * (نام کاربری)</label><input required type="tel" inputMode="numeric" pattern="09[0-9]{9}" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} style={fieldStyle} /></div>
          <div><label style={labelStyle}>جنسیت</label><select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} style={fieldStyle}><option value="unspecified">انتخاب نشده</option><option value="female">خانم</option><option value="male">آقا</option></select></div>
          <div><label style={labelStyle}>رمز عبور جدید (اختیاری)</label><input type="text" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="خالی بگذارید تا تغییر نکند" style={fieldStyle} /></div>
          <div>
            <label style={{ ...labelStyle, marginBottom: 8 }}>نقش‌ها * (حداقل یکی)</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {ROLE_OPTIONS.map(role => <label key={role.value} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 11px", background: selectedRoles.includes(role.value) ? "#2c493f" : "#202b40", border: selectedRoles.includes(role.value) ? "1px solid #80d9b0aa" : "1px solid #ffffff18", borderRadius: 11, fontSize: 12, cursor: "pointer" }}>
                <input type="checkbox" checked={selectedRoles.includes(role.value)} onChange={() => toggleRole(role.value)} style={{ accentColor: "#8296e8" }} />{role.label}
              </label>)}
            </div>
          </div>
          {needsUnit && <div>
            <label style={{ ...labelStyle, marginBottom: 8 }}>واحدها (برای نقش مالک/ساکن الزامی)</label>
            {unitsLoading ? <p style={{ color: "#a9b4c8", fontSize: 12 }}>در حال بارگذاری واحدها...</p> :
              units.length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                {units.map(unit => <button key={unit.id} type="button" onClick={() => toggleUnit(unit.id)} style={{ padding: "8px 4px", background: selectedUnits.includes(unit.id) ? "#2c493f" : "#202b40", border: selectedUnits.includes(unit.id) ? "1px solid #80d9b0aa" : "1px solid #ffffff18", borderRadius: 10, color: selectedUnits.includes(unit.id) ? "#61dba1" : "#eef3fc", fontSize: 12, cursor: "pointer" }}>{unit.unitNumber}</button>)}
              </div> : <p style={{ color: "#ee9bae", fontSize: 12 }}>فهرست واحدها دریافت نشد.</p>}
          </div>}
          {error && <p role="alert" style={{ color: "#ee9bae", fontSize: 12, margin: 0 }}>{error}</p>}
          <button type="submit" disabled={loading || unitsLoading} style={{ width: "100%", background: "linear-gradient(135deg, #687fda, #485b9c)", border: 0, borderRadius: 13, color: "white", padding: 13, fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1, marginTop: 8 }}>
            <Save size={18} /> {loading ? "در حال ذخیره..." : "ذخیره تغییرات"}
          </button>
        </div>
      </form>
    </main>
  );
}
