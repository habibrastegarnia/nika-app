"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, UserRound, ShieldCheck } from "lucide-react";

type ManagedUser = {
  id: string;
  fullName: string;
  phone: string;
  gender: "male" | "female" | "unspecified";
  isActive: boolean;
  isTest: boolean;
  roles: { role: string; unitId: string | null; unitNumber?: string | null }[];
  unitLinks?: { unitNumber: string; isOwner: boolean; isResident: boolean }[];
};

const roleTitles: Record<string, string> = {
  caretaker: "سرایدار",
  board_member: "عضو هیأت‌مدیره",
  finance_manager: "مدیر مالی",
  executive_manager: "مدیر اجرایی",
  board_chair: "رئیس هیأت‌مدیره",
};

function relationTitle(link: NonNullable<ManagedUser["unitLinks"]>[number]) {
  if (link.isOwner && link.isResident) return "مالک/ساکن";
  if (link.isOwner) return "مالک";
  if (link.isResident) return "ساکن";
  return "واحد";
}

export default function UserManagementPanel() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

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

  const visibleUsers = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return users;
    return users.filter((user) => {
      const units = (user.unitLinks || []).map((link) => link.unitNumber).join(" ");
      return [user.fullName, user.phone, units].join(" ").toLocaleLowerCase().includes(normalized);
    });
  }, [query, users]);

  return (
    <div className="nika-user-management nika-users-capsules">
      <div className="nika-user-toolbar">
        <span>{users.length.toLocaleString("fa-IR")} حساب کاربری</span>
        <button type="button" className="nika-user-refresh" onClick={() => void loadUsers()} disabled={loading}>
          <RefreshCw size={16} /> تازه‌سازی
        </button>
      </div>
      <input className="nika-users-search" type="search" value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="جست‌وجوی نام، موبایل یا شماره واحد…" aria-label="جست‌وجوی کاربران" />
      {loading && <p className="nika-user-state">در حال دریافت فهرست کاربران…</p>}
      {!loading && error && <p className="nika-user-error" role="alert">{error}</p>}
      {!loading && !error && visibleUsers.length === 0 && (
        <p className="nika-user-state">{users.length ? "کاربری با این مشخصات پیدا نشد." : "هنوز کاربری ثبت نشده است."}</p>
      )}
      {!loading && !error && visibleUsers.map((user) => {
        const links = user.unitLinks || [];
        const unitNumbers = links.map((link) => link.unitNumber);
        const relation = links.map(relationTitle).filter((value, index, all) => all.indexOf(value) === index).join("، ");
        const managementRoles = user.roles
          .filter((item) => item.role !== "owner" && item.role !== "resident")
          .map((item) => roleTitles[item.role] || item.role);
        const roleLabels = managementRoles.length ? managementRoles : ["بدون نقش مدیریتی"];

        return (
          <article className="nika-users-capsule" key={user.id}>
            <div className="nika-users-unit">
              <strong>{unitNumbers.length ? unitNumbers.join("، ") : "—"}</strong>
              <small>{unitNumbers.length ? (relation || "واحد") : "بدون واحد"}</small>
            </div>
            <div className="nika-users-main">
              <div className="nika-users-avatar" aria-hidden="true"><UserRound size={34} strokeWidth={1.65} /></div>
              <div className="nika-users-identity">
                <strong>{user.fullName || "بدون نام"}</strong>
                <small dir="ltr">{user.phone}</small>
                {user.isTest && <small className="nika-users-test">حساب آزمایشی</small>}
              </div>
              <div className="nika-users-badges">
                {roleLabels.map((label) => <span className="nika-users-role" key={label}>{label}</span>)}
                <span className={`nika-users-status${user.isActive ? "" : " inactive"}`}>
                  {user.isActive ? "فعال" : "غیرفعال"}
                </span>
              </div>
            </div>
          </article>
        );
      })}
      <p className="nika-user-footnote"><ShieldCheck size={14} /> نمایش فهرست کاربران فقط برای رئیس هیأت‌مدیره مجاز است.</p>
    </div>
  );
}
