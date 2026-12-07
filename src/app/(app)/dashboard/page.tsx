"use client";

import { useEffect, useMemo, useState, type PointerEvent } from "react";
import {
  BookOpen, Building2, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight,
  ClipboardList, Inbox, Landmark, MessageSquare, Megaphone, PenLine, Send, Users, Wallet,
} from "lucide-react";
import { useOverlay } from "@/components/overlay-provider";
import UserManagementPanel from "@/components/user-management-panel";

type PersianDay = { key: string; label: string; isToday: boolean };

function getPersianCalendar() {
  const formatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric", month: "long", day: "numeric",
  });
  const partsOf = (date: Date) => {
    const parts = formatter.formatToParts(date);
    return {
      year: parts.find((part) => part.type === "year")?.value ?? "",
      month: parts.find((part) => part.type === "month")?.value ?? "",
      day: parts.find((part) => part.type === "day")?.value ?? "",
    };
  };
  const now = new Date();
  const current = partsOf(now);
  const firstDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < 32; i += 1) {
    const previous = new Date(firstDay);
    previous.setDate(firstDay.getDate() - 1);
    const previousParts = partsOf(previous);
    if (previousParts.month !== current.month || previousParts.year !== current.year) break;
    firstDay.setDate(firstDay.getDate() - 1);
  }
  const days: PersianDay[] = [];
  for (let i = 0; i < 32; i += 1) {
    const date = new Date(firstDay);
    date.setDate(firstDay.getDate() + i);
    const parts = partsOf(date);
    if (parts.month !== current.month || parts.year !== current.year) break;
    days.push({
      key: [parts.year, parts.month, parts.day].join("-"),
      label: parts.day,
      isToday: parts.year === current.year && parts.month === current.month && parts.day === current.day,
    });
  }
  const offset = (firstDay.getDay() + 1) % 7;
  const cells: (PersianDay | null)[] = [...Array.from({ length: offset }, () => null), ...days];
  while (cells.length % 7 !== 0) cells.push(null);
  return { monthLabel: current.month + " " + current.year, cells };
}

function EmptyMessage({ children }: { children: string }) {
  return (
    <div className="nika-home-empty">
      <span className="nika-home-empty-mark"><CheckCircle2 size={19} strokeWidth={1.6} /></span>
      <p>{children}</p>
    </div>
  );
}

function MonthlyFundSlide() {
  return (
    <article className="nika-home-slide nika-home-fund">
      <header className="nika-home-slide-head">
        <div><h2>شارژ ماهیانه</h2><p>گزارش صندوق جاری ساختمان</p></div>
        <span className="nika-home-slide-icon"><Wallet size={21} /></span>
      </header>
      <div className="nika-home-fund-layout">
        <div className="nika-home-ring-wrap" aria-label="نمودار صندوق شارژ ماهیانه؛ داده‌ای برای نمایش وجود ندارد">
          <svg viewBox="0 0 160 160" className="nika-home-ring" role="img">
            <circle cx="80" cy="80" r="57" fill="none" stroke="currentColor" strokeWidth="17" opacity=".16" />
            <circle cx="80" cy="80" r="57" fill="none" stroke="currentColor" strokeWidth="1" opacity=".24" strokeDasharray="3 5" />
            <text x="80" y="77" textAnchor="middle" className="nika-home-ring-value">—</text>
            <text x="80" y="97" textAnchor="middle" className="nika-home-ring-caption">بدون داده</text>
          </svg>
        </div>
        <div className="nika-home-fund-summary">
          <div className="nika-home-fund-line"><span className="nika-home-key"><i className="nika-home-dot is-blue" />وصول‌شده</span><strong>—</strong></div>
          <div className="nika-home-fund-line"><span className="nika-home-key"><i className="nika-home-dot is-pale" />هزینه‌کرد</span><strong>—</strong></div>
          <div className="nika-home-fund-line"><span className="nika-home-key"><i className="nika-home-dot is-green" />مانده صندوق</span><strong>—</strong></div>
        </div>
      </div>
      <p className="nika-home-slide-footnote">مبالغ پس از اتصال گزارش مالی نمایش داده می‌شوند؛ در این بخش عدد نمونه درج نشده است.</p>
    </article>
  );
}

function OwnerFundSlide() {
  return (
    <article className="nika-home-slide nika-home-owner">
      <header className="nika-home-slide-head">
        <div><h2>صندوق مالکانه</h2><p>روند منابع، هزینه‌ها و مانده صندوق</p></div>
        <span className="nika-home-slide-icon"><Landmark size={21} /></span>
      </header>
      <div className="nika-home-waterfall" aria-label="نمودار آبشاری صندوق مالکانه؛ هنوز داده‌ای ثبت نشده است">
        <div className="nika-home-waterfall-grid"><span /><span /><span /><span /></div>
        <div className="nika-home-waterfall-baseline" />
        <div className="nika-home-waterfall-labels"><span>منابع</span><span>هزینه‌ها</span><span>مانده</span></div>
        <div className="nika-home-waterfall-empty">با ثبت گردش‌های صندوق، نمودار آبشاری اینجا نمایش داده می‌شود.</div>
      </div>
      <p className="nika-home-slide-footnote">هیچ رقم یا گردش مالی ساختگی در نمودار نمایش داده نمی‌شود.</p>
    </article>
  );
}

function CalendarSlide() {
  const calendar = useMemo(() => getPersianCalendar(), []);
  return (
    <article className="nika-home-slide nika-home-calendar">
      <header className="nika-home-slide-head">
        <div><h2>تقویم ساختمان</h2><p>رویدادها و تعطیلات ثبت‌شده</p></div>
        <span className="nika-home-slide-icon"><CalendarDays size={21} /></span>
      </header>
      <div className="nika-home-calendar-month">{calendar.monthLabel}</div>
      <div className="nika-home-calendar-grid" dir="rtl">
        {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((day) => <span className="nika-home-weekday" key={day}>{day}</span>)}
        {calendar.cells.map((day, index) =>
          day ? (
            <span key={day.key} className={`nika-home-calendar-day${day.isToday ? " is-today" : ""}`} aria-current={day.isToday ? "date" : undefined}>{day.label}</span>
          ) : <span key={`empty-${index}`} className="nika-home-calendar-blank" />,
        )}
      </div>
      <p className="nika-home-slide-footnote">رویدادها و تعطیلات پس از اتصال تقویم سامانه روی روز مربوط مشخص می‌شوند.</p>
    </article>
  );
}

function BoardSlide({ onOpen }: { onOpen: () => void }) {
  return (
    <article className="nika-home-slide nika-home-board">
      <header className="nika-home-slide-head">
        <div><h2>تابلوی ساختمان</h2><p>پیام‌ها و اطلاعیه‌های عمومی</p></div>
        <span className="nika-home-slide-icon"><Building2 size={21} /></span>
      </header>
      <button type="button" className="nika-home-board-card" onClick={onOpen}>
        <span className="nika-home-board-art"><Building2 size={43} strokeWidth={1.25} /></span>
        <span className="nika-home-board-copy">
          <strong>تابلوی عمومی نیکا</strong>
          <span>پیام‌های منتشرشده در این بخش نمایش داده می‌شوند.</span>
          <small>مشاهده تابلوی ساختمان <ChevronLeft size={14} /></small>
        </span>
      </button>
      <p className="nika-home-slide-footnote">در حال حاضر محتوای ثبت‌شده‌ای برای نمایش در تابلوی ساختمان در دسترس نیست.</p>
    </article>
  );
}

const shortcuts = [
  { label: "واحدها", icon: Users, description: "مشاهده واحدها و مدیریت کاربران، مالکیت و سکونت" },
  { label: "امور مالی", icon: Wallet, description: "صندوق شارژ ماهیانه و صندوق مالکانه" },
  { label: "تقویم", icon: CalendarDays, description: "تقویم شمسی و رویدادهای ساختمان" },
  { label: "پیام کاربران", icon: MessageSquare, description: "صندوق پیام‌های دریافتی، ارسالی و پیام جدید" },
  { label: "درخواست‌ها", icon: ClipboardList, description: "ثبت و پیگیری درخواست‌های ساختمان" },
  { label: "مقررات", icon: BookOpen, description: "مشاهده مقررات و مصوبات ساختمان" },
];

export default function DashboardPage() {
  const [activeSlide, setActiveSlide] = useState(1);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [pointerStart, setPointerStart] = useState<{ x: number; y: number } | null>(null);
  const { openOverlay } = useOverlay();

  const moveSlide = (direction: number) => setActiveSlide((current) => current + direction);

  useEffect(() => {
    if (transitionEnabled) return;
    const frame = requestAnimationFrame(() => setTransitionEnabled(true));
    return () => cancelAnimationFrame(frame);
  }, [transitionEnabled]);

  const handleTrackTransitionEnd = () => {
    if (activeSlide === 0) {
      setTransitionEnabled(false);
      setActiveSlide(4);
    } else if (activeSlide === 5) {
      setTransitionEnabled(false);
      setActiveSlide(1);
    }
  };

  const openMessages = () => {
    openOverlay("پیام کاربران",
      <div className="nika-home-message-hub">
        <button type="button" onClick={() => openOverlay("صندوق دریافتی", <EmptyMessage>پیام دریافتی برای نمایش وجود ندارد.</EmptyMessage>)}>
          <Inbox /><strong>دریافتی</strong>
        </button>
        <button type="button" onClick={() => openOverlay("صندوق ارسالی", <EmptyMessage>پیام ارسالی برای نمایش وجود ندارد.</EmptyMessage>)}>
          <Send /><strong>ارسالی</strong>
        </button>
        <button type="button" onClick={() => openOverlay("پیام جدید",
          <div className="nika-home-message-targets">
            <button type="button" onClick={() => openOverlay("پیام عمومی", <p>ارسال پیام عمومی پس از اتصال سرویس پیام‌ها در دسترس خواهد بود.</p>)}>
              <Megaphone /><span><strong>عمومی</strong><small>انتشار در فضای عمومی ساختمان</small></span>
            </button>
            <button type="button" onClick={() => openOverlay("پیام به هیأت‌مدیره", <p>ارسال پیام به هیأت‌مدیره پس از اتصال سرویس پیام‌ها در دسترس خواهد بود.</p>)}>
              <Users /><span><strong>هیأت‌مدیره</strong><small>ارتباط با اعضای هیأت‌مدیره</small></span>
            </button>
            <button type="button" onClick={() => openOverlay("پیام به مدیر اجرایی", <p>ارسال پیام به مدیر اجرایی پس از اتصال سرویس پیام‌ها در دسترس خواهد بود.</p>)}>
              <PenLine /><span><strong>مدیر اجرایی</strong><small>ارتباط با مدیر اجرایی ساختمان</small></span>
            </button>
          </div>,
        )}>
          <PenLine /><strong>پیام جدید</strong>
        </button>
      </div>,
    );
  };

  const openFinance = () => openOverlay("امور مالی",
    <div className="nika-home-overlay-list">
      <button type="button" onClick={() => openOverlay("شارژ ماهیانه", <EmptyMessage>گزارش صندوق شارژ ماهیانه هنوز به اطلاعات مالی متصل نشده است.</EmptyMessage>)}>
        <Wallet /><span><strong>شارژ ماهیانه</strong><small>وصولی‌ها، هزینه‌ها و مانده صندوق</small></span>
      </button>
      <button type="button" onClick={() => openOverlay("صندوق مالکانه", <EmptyMessage>گزارش صندوق مالکانه هنوز به اطلاعات مالی متصل نشده است.</EmptyMessage>)}>
        <Landmark /><span><strong>صندوق مالکانه</strong><small>منابع، هزینه‌ها و مانده صندوق</small></span>
      </button>
    </div>,
  );

  const openShortcut = (label: string, description: string) => {
    if (label === "پیام کاربران") return openMessages();
    if (label === "امور مالی") return openFinance();
    if (label === "تقویم") return openOverlay("تقویم ساختمان", <EmptyMessage>رویدادهای ساختمان پس از اتصال تقویم نمایش داده می‌شوند.</EmptyMessage>);
    if (label === "واحدها") return openOverlay("مدیریت کاربران", <UserManagementPanel />);
    if (label === "درخواست‌ها") return openOverlay("درخواست‌ها", <EmptyMessage>درخواست‌های ثبت‌شده پس از اتصال بخش درخواست‌ها نمایش داده می‌شوند.</EmptyMessage>);
    openOverlay(label, <p>{description}</p>);
  };

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    setPointerStart({ x: event.clientX, y: event.clientY });
  };
  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.15) moveSlide(dx > 0 ? -1 : 1);
    setPointerStart(null);
  };

  return (
    <div className="nika-home-dashboard">
      <section className="nika-home-carousel" aria-label="خلاصه وضعیت ساختمان"
        onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={() => setPointerStart(null)}>
        <div className="nika-home-track" onTransitionEnd={handleTrackTransitionEnd}
          style={{ transform: `translateX(-${activeSlide * 100}%)`, transition: transitionEnabled ? undefined : "none" }}>
          <BoardSlide onOpen={() => openOverlay("تابلوی ساختمان", <EmptyMessage>مطلبی برای نمایش در تابلوی ساختمان ثبت نشده است.</EmptyMessage>)} />
          <MonthlyFundSlide />
          <OwnerFundSlide />
          <CalendarSlide />
          <BoardSlide onOpen={() => openOverlay("تابلوی ساختمان", <EmptyMessage>مطلبی برای نمایش در تابلوی ساختمان ثبت نشده است.</EmptyMessage>)} />
          <MonthlyFundSlide />
        </div>
      </section>

      <div className="nika-home-slide-controls">
        <button type="button" className="nika-home-arrow" aria-label="اسلاید قبلی" onClick={() => moveSlide(-1)}><ChevronRight size={17} /></button>
        <div className="nika-home-dots">
          {[0, 1, 2, 3].map((index) => (
            <button key={index} type="button" className={`nika-home-dot${((activeSlide - 1 + 4) % 4) === index ? " is-active" : ""}`}
              aria-label={`اسلاید ${index + 1}`} aria-current={((activeSlide - 1 + 4) % 4) === index ? "true" : undefined}
              onClick={() => setActiveSlide(index + 1)} />
          ))}
        </div>
        <button type="button" className="nika-home-arrow" aria-label="اسلاید بعدی" onClick={() => moveSlide(1)}><ChevronLeft size={17} /></button>
      </div>

      <section className="nika-home-shortcuts" aria-label="دسترسی سریع">
        {shortcuts.map(({ label, icon: Icon, description }) => (
          <button key={label} type="button" className="nika-home-shortcut" onClick={() => openShortcut(label, description)}>
            <span className="nika-home-shortcut-icon"><Icon size={24} strokeWidth={1.7} /></span>
            <span>{label}</span>
          </button>
        ))}
      </section>

      <section className="nika-home-messages">
        <div className="nika-home-section-head">
          <h2>پیام کاربران</h2>
          <button type="button" onClick={openMessages}>مشاهده پیام‌ها <ChevronLeft size={14} /></button>
        </div>
        <button type="button" className="nika-home-message-preview" onClick={openMessages}>
          <span className="nika-home-message-icon"><MessageSquare size={22} /></span>
          <span><strong>صندوق پیام‌های کاربران</strong><small>دریافتی، ارسالی و ارسال پیام جدید</small></span>
          <ChevronLeft size={17} />
        </button>
      </section>
    </div>
  );
}
