"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LogOut, UserRound, Wallet, MessageSquare, Home } from "lucide-react";
import { OverlayProvider, useOverlay } from "@/components/overlay-provider";

interface UserData {
  id: string;
  fullName: string;
  phone: string;
  roles: { role: string; unitId: string | null }[];
  isTest?: boolean;
}

function AppFrame({ user, children }: { user: UserData; children: ReactNode }) {
  const router = useRouter();
  const { openOverlay, closeOverlay } = useOverlay();

  const confirmLogout = () => {
    openOverlay(
      "خروج از حساب",
      <div>
        <p>آیا می‌خواهید از حساب کاربری خود خارج شوید؟</p>
        <div className="nika-overlay-actions">
          <button
            type="button"
            className="nika-overlay-action"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              closeOverlay();
              router.replace("/login");
              router.refresh();
            }}
          >
            خروج از حساب
          </button>
          <button type="button" className="nika-overlay-action secondary" onClick={closeOverlay}>
            انصراف
          </button>
        </div>
      </div>,
    );
  };

  const roleLabel = [
    user.roles.some((r) => r.role === "owner") && user.roles.some((r) => r.role === "resident") ? "مالک/ساکن" : "",
    user.roles.some((r) => r.role === "owner") && !user.roles.some((r) => r.role === "resident") ? "مالک" : "",
    user.roles.some((r) => r.role === "resident") && !user.roles.some((r) => r.role === "owner") ? "ساکن" : "",
    user.roles.some((r) => r.role === "board_chair") ? "رئیس هیأت‌مدیره" : "",
    user.roles.some((r) => r.role === "board_member") ? "عضو هیأت‌مدیره" : "",
    user.roles.some((r) => r.role === "finance_manager") ? "مدیر مالی" : "",
    user.roles.some((r) => r.role === "executive_manager") ? "مدیر اجرایی" : "",
    user.roles.some((r) => r.role === "caretaker") ? "سرایدار" : "",
  ].filter(Boolean).join(" · ");

  return (
    <main className="phone">
      <header className="header">
        <div className="header-user">
          <button
            type="button"
            className="header-action"
            aria-label="حساب من"
            onClick={() =>
              openOverlay(
                "حساب من",
                <div>
                  <p><strong>{user.fullName}</strong></p>
                  <p>شماره همراه: {user.phone}</p>
                  <p>نقش‌ها: {roleLabel || "کاربر سامانه"}</p>
                  <div className="nika-overlay-actions">
                    <button className="nika-overlay-action" type="button" onClick={() => openOverlay("ویرایش حساب", <p>فرم ویرایش اطلاعات حساب در مرحله تکمیل قابلیت‌ها به این پنجره متصل می‌شود.</p>)}>ویرایش اطلاعات</button>
                  </div>
                </div>,
              )
            }
          >
            <UserRound size={20} />
          </button>
          <div className="header-copy">
            <h1>{user.fullName}</h1>
            <p>{roleLabel || "کاربر سامانه نیکا"}{user.isTest ? " · حساب آزمایشی" : ""}</p>
          </div>
        </div>
        <div className="header-tools">
          <button
            className="header-action header-logout"
            type="button"
            onClick={confirmLogout}
            title="خروج"
            aria-label="خروج از حساب"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {children}

      <nav className="bottom-nav" aria-label="دسترسی سریع پایین صفحه">
        <button className="nav-item active" type="button" onClick={() => openOverlay("خانه", <p>شما در صفحه اصلی سامانه نیکا هستید.</p>)}>
          <Home size={21} /><span>خانه</span>
        </button>
        <button className="nav-item" type="button" onClick={() => openOverlay("حساب من", <><p>{user.fullName}</p><p>{roleLabel || "عضو ساختمان نیکا"}</p></>)}>
          <UserRound size={21} /><span>حساب من</span>
        </button>
        <button className="nav-item" type="button" onClick={() => openOverlay("امور مالی", <p>گزارش صندوق شارژ ماهیانه و صندوق مالکانه از همین پنجره در دسترس خواهد بود.</p>)}>
          <Wallet size={21} /><span>مالی</span>
        </button>
        <button className="nav-item" type="button" onClick={() => openOverlay("پیام کاربران", <p>برای مشاهده صندوق دریافتی، ارسالی یا نوشتن پیام جدید، از میانبر پیام کاربران در صفحه اصلی استفاده کنید.</p>)}>
          <MessageSquare size={21} /><span>پیام‌ها</span>
        </button>
      </nav>
    </main>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() as Promise<{ user: UserData }> : null))
      .then((data) => {
        if (!active) return;
        if (!data?.user) {
          router.replace("/login");
          return;
        }
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });
    return () => { active = false; };
  }, [router]);

  if (loading || !user) {
    return <div className="nika-loading">در حال بارگذاری نیکا…</div>;
  }

  return (
    <OverlayProvider>
      <AppFrame user={user}>{children}</AppFrame>
    </OverlayProvider>
  );
}
