"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Home,
  User,
  Wallet,
  MessageSquare,
  Users,
  FileText,
  Calendar,
  Settings,
  LogOut,
  Sun,
  Moon,
} from "lucide-react";

interface UserData {
  id: string;
  fullName: string;
  phone: string;
  roles: string[];
  activeUnitId: string | null;
  units: Array<{ id: string; unitNumber: string }>;
}

const NAV_ITEMS: Record<string, Array<{ icon: any; label: string; href: string }>> = {
  resident: [
    { icon: Home, label: "خانه", href: "/dashboard" },
    { icon: Wallet, label: "شارژ من", href: "/payments" },
    { icon: MessageSquare, label: "تابلو", href: "/board" },
    { icon: MessageSquare, label: "پیام‌ها", href: "/messages" },
    { icon: User, label: "حساب من", href: "/profile" },
  ],
  owner: [
    { icon: Home, label: "خانه", href: "/dashboard" },
    { icon: Wallet, label: "شارژ مالکانه", href: "/owner-payments" },
    { icon: FileText, label: "واحدها", href: "/units" },
    { icon: MessageSquare, label: "تابلو", href: "/board" },
    { icon: MessageSquare, label: "پیام‌ها", href: "/messages" },
  ],
  finance: [
    { icon: Home, label: "داشبورد", href: "/dashboard" },
    { icon: FileText, label: "تأیید واریزی", href: "/finance/approve" },
    { icon: Wallet, label: "هزینه‌ها", href: "/finance/expenses" },
    { icon: FileText, label: "گزارش‌ها", href: "/finance/reports" },
    { icon: MessageSquare, label: "پیام‌ها", href: "/messages" },
  ],
  chair: [
    { icon: Home, label: "داشبورد", href: "/dashboard" },
    { icon: Users, label: "مدیریت کاربران", href: "/users" },
    { icon: FileText, label: "مدیریت واحدها", href: "/units" },
    { icon: Settings, label: "تنظیمات", href: "/settings" },
    { icon: FileText, label: "گزارش‌ها", href: "/reports" },
  ],
  executive: [
    { icon: Home, label: "داشبورد", href: "/dashboard" },
    { icon: Wallet, label: "ثبت هزینه", href: "/expenses/create" },
    { icon: FileText, label: "پیگیری هزینه", href: "/expenses/track" },
    { icon: Calendar, label: "تقویم", href: "/calendar" },
    { icon: MessageSquare, label: "پیام‌ها", href: "/messages" },
  ],
  janitor: [
    { icon: MessageSquare, label: "تابلو", href: "/board" },
    { icon: MessageSquare, label: "پیام‌ها", href: "/messages" },
  ],
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [activeRole, setActiveRole] = useState("resident");
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true);

  // تشخیص تم ذخیره‌شده
  useEffect(() => {
    const savedTheme = localStorage.getItem("nika-theme");
    if (savedTheme === "light") {
      setDarkMode(false);
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      setDarkMode(true);
      document.documentElement.removeAttribute("data-theme");
    }
  }, []);

  const toggleTheme = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    if (newMode) {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("nika-theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
      localStorage.setItem("nika-theme", "light");
    }
  };

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => (res.ok ? (await res.json()) as { user?: UserData } : null))
      .then((data) => {
        if (!data?.user) {
          router.push("/login");
          return;
        }
        setUser(data.user);
        if (data.user.roles.includes("chairman")) setActiveRole("chair");
        else if (data.user.roles.includes("financial_manager")) setActiveRole("finance");
        else if (data.user.roles.includes("executive_manager")) setActiveRole("executive");
        else if (data.user.roles.includes("owner")) setActiveRole("owner");
        else setActiveRole("resident");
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
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", color: "#a9b4c8" }}>
        در حال بارگذاری...
      </div>
    );
  }

  const navItems = NAV_ITEMS[activeRole] || NAV_ITEMS.resident;

  return (
    <main className="phone">
      {/* هدر با دکمه تم و خروج */}
      <header className="header">
        <div className="avatar">{user.fullName.charAt(0)}</div>
        <div className="headcopy">
          <strong>{user.fullName}</strong>
          <small>
            {user.roles.join(" / ")} {user.activeUnitId ? `· واحد ${user.activeUnitId}` : ""}
          </small>
        </div>
        <div className="tools">
          {/* دکمه تغییر تم */}
          <button className="tool" onClick={toggleTheme} title={darkMode ? "حالت روشن" : "حالت تاریک"}>
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {/* دکمه خروج */}
          <button
            className="tool"
            onClick={handleLogout}
            title="خروج از حساب"
            style={{ color: "#f0a0ad" }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* اسلایدر */}
      <section className="panel carousel">
        <div className="track" id="track">
          <article className="slide">
            <div className="slide-title">شارژ ماهیانه</div>
            <div className="sub">وضعیت پرداخت · آذر ۱۴۰۵</div>
            <div className="slide-body">
              <svg className="donut" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="56" fill="none" stroke="#dce7e1" strokeWidth="24" />
                <circle cx="80" cy="80" r="56" fill="none" stroke="#83b99a" strokeWidth="24" strokeDasharray="31 352" strokeDashoffset="0" transform="rotate(-90 80 80)" />
                <circle cx="80" cy="80" r="56" fill="none" stroke="#16845b" strokeWidth="24" strokeDasharray="253 352" strokeDashoffset="-31" transform="rotate(-90 80 80)" />
                <text x="80" y="77" textAnchor="middle" fill="currentColor" fontSize="17" fontWeight="bold">۸۱٪</text>
                <text x="80" y="94" textAnchor="middle" fill="currentColor" fontSize="9">وصول</text>
              </svg>
              <div className="legend">
                <div><span className="dot" style={{ background: "#16845b" }}></span>وصول‌شده<b>۲۵٬۹۶۰٬۰۰۰ تومان</b></div>
                <div><span className="dot" style={{ background: "#83b99a" }}></span>در انتظار تأیید<b>۳٬۰۰۰٬۰۰۰ تومان</b></div>
                <div><span className="dot" style={{ background: "#dce7e1" }}></span>پرداخت ثبت‌نشده<b>۳٬۰۴۰٬۰۰۰ تومان</b></div>
              </div>
            </div>
          </article>
          <article className="slide">
            <div className="slide-title">توزیع هزینه‌های صندوق جاری</div>
            <div className="sub">مجموع هزینه‌های قطعی · آذر ۱۴۰۵</div>
            <div className="slide-body">
              <svg className="donut" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="56" fill="none" stroke="#3b82f6" strokeWidth="24" strokeDasharray="105 352" />
                <circle cx="80" cy="80" r="56" fill="none" stroke="#16a34a" strokeWidth="24" strokeDasharray="75 352" strokeDashoffset="-105" />
                <circle cx="80" cy="80" r="56" fill="none" stroke="#eab308" strokeWidth="24" strokeDasharray="65 352" strokeDashoffset="-180" />
                <circle cx="80" cy="80" r="56" fill="none" stroke="#f97316" strokeWidth="24" strokeDasharray="107 352" strokeDashoffset="-245" />
              </svg>
              <div className="legend">
                <div>قبوض آب و برق<b>۳۵٪</b></div>
                <div>حقوق و دستمزد<b>۲۴٪</b></div>
                <div>نظافت و نگهداری<b>۱۹٪</b></div>
                <div>تعمیرات و تأسیسات<b>۲۲٪</b></div>
              </div>
            </div>
          </article>
          <article className="slide">
            <div className="slide-title">تقویم ماهانه ساختمان</div>
            <div className="sub">آذر ۱۴۰۵</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6, marginTop: 16, textAlign: "center", fontSize: 10, color: "var(--muted)" }}>
              <span>ش</span><span>ی</span><span>د</span><span>س</span><span>چ</span><span>پ</span><span>ج</span>
              <span>۱</span><span>۲</span><span>۳</span><span>۴</span><span>۵</span><span>۶</span><span style={{ color: "#e77b83" }}>۷</span>
              <span>۸</span><span>۹</span><span>۱۰</span><span>۱۱</span><span>۱۲</span><span>۱۳</span><span style={{ color: "#e77b83" }}>۱۴</span>
              <span>۱۵</span><span>۱۶</span><span>۱۷</span><span style={{ background: "#55c99a", color: "#152336", borderRadius: "50%", padding: 5 }}>۱۸</span><span>۱۹</span><span>۲۰</span><span>۲۱</span>
            </div>
          </article>
          <article className="slide">
            <div className="slide-title">تابلوی ساختمان</div>
            <div className="board-card">
              <div className="board-art">⌂</div>
              <div className="board-copy">
                <small>مدیریت · ۲ آذر ۱۴۰۵</small>
                <strong>اطلاعیه سرویس دوره‌ای آسانسور</strong>
                <p>ساکنان گرامی، سرویس دوره‌ای آسانسور روز چهارشنبه انجام می‌شود.</p>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* میانبرهای داینامیک */}
      <section className="categories">
        {activeRole === "chair" && (
          <>
            <button className="category" onClick={() => router.push("/users")}>
              <Users size={24} className="caticon" />
              مدیریت کاربران
            </button>
            <button className="category" onClick={() => router.push("/units")}>
              <FileText size={24} className="caticon" />
              مدیریت واحدها
            </button>
            <button className="category" onClick={() => router.push("/settings")}>
              <Settings size={24} className="caticon" />
              تنظیمات شارژ
            </button>
          </>
        )}
        {activeRole === "finance" && (
          <>
            <button className="category" onClick={() => router.push("/finance/approve")}>
              <FileText size={24} className="caticon" />
              تأیید واریزی
            </button>
            <button className="category" onClick={() => router.push("/finance/expenses")}>
              <Wallet size={24} className="caticon" />
              ثبت هزینه
            </button>
            <button className="category" onClick={() => router.push("/finance/reports")}>
              <FileText size={24} className="caticon" />
              گزارش‌ها
            </button>
          </>
        )}
        {(activeRole === "resident" || activeRole === "owner") && (
          <>
            <button className="category"><FileText size={24} className="caticon" />مقررات</button>
            <button className="category"><Calendar size={24} className="caticon" />تقویم</button>
            <button className="category"><MessageSquare size={24} className="caticon" />درخواست‌ها</button>
          </>
        )}
        {activeRole === "executive" && (
          <>
            <button className="category"><Wallet size={24} className="caticon" />ثبت هزینه</button>
            <button className="category"><FileText size={24} className="caticon" />پیگیری هزینه</button>
            <button className="category"><Calendar size={24} className="caticon" />تقویم</button>
          </>
        )}
      </section>

      {/* چرخه پیام‌ها */}
      <div className="notice-head">
        <h2>♧ پیام کاربران</h2>
        <button>نمایش همه ←</button>
      </div>
      <section className="notice">
        <div className="viewport" id="viewport">
          <div className="msg active">
            <div className="meta"><span>واحد ۱۰۱ · ساکن</span><span>امروز، ۱۰:۲۵</span></div>
            <strong>پیشنهاد برای فضای سبز</strong>
            <p>اگر موافق باشید برای ورودی ساختمان چند گلدان مقاوم به سرما تهیه کنیم.</p>
          </div>
          <div className="msg next">
            <div className="meta"><span>واحد ۲۰۸ · مالک</span><span>دیروز، ۱۸:۴۰</span></div>
            <strong>تشکر از مدیریت</strong>
            <p>از پیگیری و رسیدگی سریع به مشکل روشنایی پارکینگ سپاسگزارم.</p>
          </div>
          <div className="msg hidden">
            <div className="meta"><span>واحد ۱۱۵ · ساکن</span><span>۲ روز قبل</span></div>
            <strong>یادآوری نظافت</strong>
            <p>لطفاً در صورت امکان برنامه نظافت راه‌پله‌ها اطلاع‌رسانی شود.</p>
          </div>
          <div className="msg hidden">
            <div className="meta"><span>واحد ۳۰۲ · مالک/ساکن</span><span>۳ روز قبل</span></div>
            <strong>جلسه ساختمان</strong>
            <p>پیشنهاد می‌کنم زمان جلسه بعدی در تقویم ساختمان ثبت شود.</p>
          </div>
        </div>
        <div className="notice-foot">
          <span id="status">پیام ۱ از ۴</span>
          <button id="pause">توقف پخش</button>
        </div>
      </section>

      {/* نوار پایین داینامیک */}
      <nav className="bottom">
        {navItems.map((item, i) => (
          <button key={i} className="nav" onClick={() => router.push(item.href)}>
            <item.icon size={20} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
