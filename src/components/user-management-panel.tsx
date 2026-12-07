"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, UserRound, ShieldCheck } from "lucide-react";

type ManagedUser = {
  id: string;
  fullName: string;
  phone: string;
  gender: "male" | "female" | "unspecified";
  isActive: boolean;
  isTest: boolean;
  roles: { role: string; unitId: string | null; unitNumber?: string | null }[];
};

const roleTitles: Record<string, string> = {
  owner: "مالک",
  resident: "ساکن",
  caretaker: "سرایدار",
  board_member: "عضو هیأت‌مدیره",
  finance_manager: "مدیر مالی",
  executive_manager: "مدیر اجرایی",
  board_chair: "رئیس هیأت‌مدیره",
};

export default function UserManagementPanel() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/users", { cache: "no-store" });
      const data = (await response.json()) as { error?: string; users?: ManagedUser[] };
      if (!response.ok) throw new Error(data.error || "دریافت فهرست کاربران ناموفق بود");
      setUsers(data.users || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطای ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadUsers(); }, [loadUsers]);

  return (
    <div className="nika-user-management">
      <div className="nika-user-toolbar">
        <span>{users.length.toLocaleString("fa-IR")} حساب</span>
        <button type="button" className="nika-user-refresh" onClick={() => void loadUsers()} disabled={loading}>
          <RefreshCw size={16} /> تازه‌سازی
        </button>
      </div>
      {loading && <p className="nika-user-state">در حال دریافت فهرست کاربران…</p>}
      {!loading && error && <p className="nika-user-error" role="alert">{error}</p>}
      {!loading && !error && users.length === 0 && <p className="nika-user-state">هنوز کاربری ثبت نشده است.</p>}
      {!loading && !error && users.map((user) => {
        const labels = user.roles.map((item) => `${roleTitles[item.role] || item.role}${item.unitNumber ? ` · واحد ${item.unitNumber}` : ""}`);
        return (
          <article className="nika-managed-user" key={user.id}>
            <div className="nika-managed-avatar"><UserRound size={21} /></div>
            <div className="nika-managed-copy">
              <strong>{user.fullName}</strong>
              <span>{user.phone}</span>
              <small>{user.gender === "male" ? "مرد" : user.gender === "female" ? "زن" : "جنسیت نامشخص"}</small>
              <small>{labels.join(" · ") || "بدون نقش فعال"}</small>
              {user.isTest && <small className="nika-test-label">حساب آزمایشی</small>}
            </div>
            <span className={user.isActive ? "nika-user-status active" : "nika-user-status"}>
              {user.isActive ? "فعال" : "غیرفعال"}
            </span>
          </article>
        );
      })}
      <p className="nika-user-footnote"><ShieldCheck size={14} /> نمایش فهرست فقط برای رئیس هیأت‌مدیره مجاز است؛ عملیات ایجاد و ویرایش در مرحله بعد متصل می‌شود.</p>
    </div>
  );
}
