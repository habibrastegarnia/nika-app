"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, User, Wallet, MessageSquare, Home } from "lucide-react";

interface UserData {
  id: string;
  fullName: string;
  phone: string;
  roles: string[];
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  fetch("/api/auth/me")
    .then((res) => {
      if (!res.ok) return null;
      return res.json() as Promise<{ user: UserData }>;
    })
    .then((data) => {
      if (!data?.user) {
        router.push("/login");
        return;
      }
      setUser(data.user);
      setLoading(false);
    })
    .catch(() => router.push("/login"));
}, [router]);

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
              {user.roles.includes("owner") && user.roles.includes("resident") ? " / " : ""}
              {user.roles.includes("resident") ? "ساکن" : ""}
            </p>
          </div>
        </div>
        <div className="header-tools">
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
        <button className="nav-item active">
          <Home size={21} />
          <span>خانه</span>
        </button>
        <button className="nav-item">
          <User size={21} />
          <span>حساب من</span>
        </button>
        <button className="nav-item">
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
