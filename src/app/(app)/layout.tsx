"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, User, Wallet, MessageSquare, Home } from "lucide-react";

interface UnitData {
  id: string;
  unitNumber: string;
}

interface UserData {
  id: string;
  fullName: string;
  phone: string;
  roles: string[];
  units: UnitData[];
  activeUnitId: string | null;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [switchingUnit, setSwitchingUnit] = useState(false);

  const loadUser = async () => {
    const response = await fetch("/api/auth/me", { cache: "no-store" });
    if (!response.ok) {
      router.push("/login");
      return;
    }
    const data = await response.json() as { user: UserData };
    setUser(data.user);
    setLoading(false);
  };

  useEffect(() => {
    loadUser().catch(() => router.push("/login"));
  }, [router]);

  const handleUnitChange = async (unitId: string) => {
    if (!unitId || switchingUnit || unitId === user?.activeUnitId) return;
    setSwitchingUnit(true);
    try {
      const response = await fetch("/api/units/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unitId }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { error?: string };
        window.alert(data.error || "تغییر واحد انجام نشد");
        return;
      }
      await loadUser();
      router.refresh();
    } catch {
      window.alert("خطا در ارتباط با سرور");
    } finally {
      setSwitchingUnit(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  if (loading || !user) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
          color: "#a9b4c8",
        }}
      >
        در حال بارگذاری...
      </div>
    );
  }

  const activeUnit = user.units.find((unit) => unit.id === user.activeUnitId);

  return (
    <main className="phone">
      <header className="header">
        <div className="header-user">
          <div
            style={{
              width: 49,
              height: 49,
              borderRadius: 16,
              background: "linear-gradient(145deg,#8b9be0,#44558f)",
              display: "grid",
              placeItems: "center",
              fontSize: 21,
              color: "white",
            }}
          >
            {user.fullName.charAt(0)}
          </div>
          <div className="header-copy">
            <h1>{user.fullName}</h1>
            <p>
              {user.roles.includes("owner") ? "مالک" : ""}
              {user.roles.includes("owner") && user.roles.includes("resident") ? "/" : ""}
              {user.roles.includes("resident") ? "ساکن" : ""}
            </p>
          </div>
        </div>
        <div className="header-tools" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {user.units.length > 1 ? (
            <select
              aria-label="انتخاب واحد فعال"
              value={user.activeUnitId ?? ""}
              disabled={switchingUnit}
              onChange={(event) => handleUnitChange(event.target.value)}
              style={{ maxWidth: 105, height: 38, borderRadius: 11, padding: "0 8px", border: "1px solid rgba(255,255,255,0.16)", background: "#30394b", color: "#fff", fontFamily: "inherit", fontSize: 13 }}
            >
              {user.units.map((unit) => (
                <option key={unit.id} value={unit.id}>واحد {unit.unitNumber}</option>
              ))}
            </select>
          ) : activeUnit ? (
            <span style={{ color: "#dce4f5", fontSize: 13, whiteSpace: "nowrap" }}>واحد {activeUnit.unitNumber}</span>
          ) : null}
          <button
            className="header-action header-logout"
            type="button"
            onClick={handleLogout}
            title="خروج"
            style={{
              width: 39,
              height: 39,
              borderRadius: 13,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "#30394b",
              color: "#f0a0ad",
              cursor: "pointer",
              display: "grid",
              placeItems: "center",
            }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {children}

      <nav className="bottom-nav">
        <Link href="/dashboard" className="nav-item active">
          <Home size={21} />
          <span>خانه</span>
        </Link>
        <button className="nav-item">
          <User size={21} />
          <span>حساب من</span>
        </button>
        <button className="nav-item" onClick={() => router.push("/payments")}>
          <Wallet size={21} />
          <span>مالی</span>
        </button>
        <button className="nav-item">
          <MessageSquare size={21} />
          <span>پیام‌ها</span>
        </button>
      </nav>
    </main>
  );
}
