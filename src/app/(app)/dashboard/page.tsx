"use client";

import {
  Wallet, CalendarDays, MessageSquare, ClipboardList, Users, BookOpen,
  Inbox, Send, PenSquare, ChevronLeft, ChevronRight, Building2,
  Megaphone, UserRound, Wrench, ShieldCheck, ArrowDownRight,
} from "lucide-react";
import { useRef, useState } from "react";
import { useOverlay } from "@/components/overlay-provider";
import UserManagementPanel from "@/components/user-management-panel";

const shortcuts = [
  { label: "واحدها", icon: Users, description: "مشاهده واحدها و اطلاعات مالکیت و سکونت" },
  { label: "امور مالی", icon: Wallet, description: "صندوق شارژ ماهیانه و صندوق مالکانه" },
  { label: "تقویم", icon: CalendarDays, description: "تقویم شمسی و رویدادهای ساختمان" },
  { label: "پیام کاربران", icon: MessageSquare, description: "صندوق پیام‌های دریافتی و ارسالی و ارسال پیام جدید" },
  { label: "درخواست‌ها", icon: ClipboardList, description: "ثبت و پیگیری درخواست‌های ساختمان" },
  { label: "مقررات", icon: BookOpen, description: "مشاهده مقررات و مصوبات ساختمان" },
  { label: "مدیریت کاربران", icon: UserRound, description: "مدیریت حساب‌ها، نقش‌ها و ارتباط کاربران با واحدها" },
  { label: "خدمات ساختمان", icon: Wrench, description: "خدمات و امور اجرایی مجتمع" },
];

function PlaceholderPanel({ description }: { description: string }) {
  return (
    <div className="nika-panel-placeholder">
      <p>{description}</p>
      <p>این بخش در حال تطبیق با ساختار داده و سرویس‌های معماری جدید نیکاست. تا زمان اتصال، اطلاعات ساختگی نمایش داده نمی‌شود.</p>
    </div>
  );
}

function MonthlySlide({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="slide-open" onClick={onOpen} aria-label="بازکردن گزارش شارژ ماهیانه">
      <article className="slide financial">
        <header className="slide-head">
          <div><div className="slide-title">شارژ ماهیانه</div><div className="fin-period-label">ماه جاری</div></div>
          <span className="slide-month-label">گزارش ماهانه</span>
        </header>
        <div className="slide-body">
          <div className="donut-wrap">
            <svg className="donut" viewBox="0 0 160 160" aria-hidden="true">
              <circle cx="80" cy="80" r="56" fill="none" stroke="#dce7e1" strokeWidth="24" opacity=".22" />
              <circle cx="80" cy="80" r="56" fill="none" stroke="#83b99a" strokeWidth="24" strokeDasharray="0 352" transform="rotate(-90 80 80)" />
              <circle cx="80" cy="80" r="56" fill="none" stroke="#16845b" strokeWidth="24" strokeDasharray="0 352" transform="rotate(-90 80 80)" />
            </svg>
          </div>
          <div className="legend legacy-fin-legend">
            <div>
              <div className="fin-label"><i className="legend-dot" style={{ background: "#16845b" }} />وصول‌شده</div>
              <div className="fin-percent">—</div><div className="fin-detail">مبلغ پرداخت‌های تأییدشده</div>
            </div>
            <div>
              <div className="fin-label"><i className="legend-dot" style={{ background: "#83b99a" }} />در انتظار تأیید</div>
              <div className="fin-percent">—</div><div className="fin-detail">پرداخت‌های در انتظار بررسی</div>
            </div>
            <div>
              <div className="fin-label"><i className="legend-dot" style={{ background: "#dce7e1" }} />پرداخت‌نشده</div>
              <div className="fin-percent">—</div><div className="fin-detail">مانده شارژ واحدها</div>
            </div>
          </div>
          <div className="summary legacy-debt-summary">
            <span className="summary-icon"><Building2 size={21} /></span>
            <span className="summary-label">واحدهای بدهکار</span>
            <span className="summary-value">—</span>
          </div>
        </div>
        <div className="tap-note">برای مشاهده جزئیات صندوق، اسلاید را لمس کنید</div>
      </article>
    </button>
  );
}

function OwnerSlide({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="slide-open" onClick={onOpen} aria-label="بازکردن گزارش صندوق مالکانه">
      <article className="slide owner-slide">
        <header className="slide-head">
          <div>
            <div className="slide-title">صندوق مالکانه</div>
            <div className="slide-totals">
              <div className="total">مجموع منابع<strong>—</strong></div>
              <div className="total">هزینه‌های قطعی<strong>—</strong></div>
              <div className="total">موجودی فعلی<strong>—</strong></div>
            </div>
          </div>
          <Building2 size={22} strokeWidth={1.7} />
        </header>
        <div className="owner-chart" aria-hidden="true">
          <div className="owner-chart-axis"><span>—</span><span>—</span><span>—</span><span>—</span></div>
          <div className="owner-chart-plot">
            <div className="owner-guide owner-guide-top" />
            <div className="owner-guide owner-guide-bottom" />
            <div className="owner-bars">
              <div className="owner-bar-slot"><span className="owner-bar empty-bar" /><small>منابع</small></div>
              <div className="owner-bar-slot"><span className="owner-bar empty-bar" /><small>پرداخت‌ها</small></div>
              <div className="owner-bar-slot"><span className="owner-bar expense-bar" /><small>هزینه‌ها</small></div>
              <div className="owner-bar-slot"><span className="owner-bar empty-bar" /><small>مانده</small></div>
            </div>
          </div>
          <div className="owner-chart-legend"><span><i />منابع و مانده</span><span><i className="expense-key" />هزینه‌ها</span></div>
        </div>
        <div className="tap-note">نمودار آبشاری صندوق مالکانه · پس از اتصال اطلاعات مالی تکمیل می‌شود</div>
      </article>
    </button>
  );
}

function CalendarSlide({ onOpen }: { onOpen: () => void }) {
  const weekdays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
  return (
    <button type="button" className="slide-open" onClick={onOpen} aria-label="بازکردن تقویم ساختمان">
      <article className="slide weekly">
        <header className="slide-head">
          <div><div className="slide-title">تقویم ماهانه ساختمان</div><div className="weekly-range">رویدادها و برنامه‌های مجتمع</div></div>
          <CalendarDays size={22} strokeWidth={1.7} />
        </header>
        <div className="legacy-calendar">
          {weekdays.map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
          {Array.from({ length: 35 }, (_, i) => <span className="calendar-day" key={i} />)}
        </div>
        <div className="weekly-events">
          <div className="weekly-empty">برای نمایش رویدادهای ساختمان، تقویم را باز کنید.</div>
        </div>
        <div className="tap-note">تعطیلات و رویدادهای ساختمان در تقویم اصلی نمایش داده می‌شوند</div>
      </article>
    </button>
  );
}

function BoardSlide({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="slide-open" onClick={onOpen} aria-label="بازکردن تابلوی ساختمان">
      <article className="slide board">
        <header className="slide-head"><div className="slide-title">تابلوی ساختمان</div><span className="board-all">مشاهده همه ←</span></header>
        <div className="slide-body">
          <div className="board-card">
            <div className="board-photo" aria-hidden="true">
              <svg className="building" viewBox="0 0 120 150">
                <defs><linearGradient id="nikaBuildingGradient" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#d6e2f2" /><stop offset="1" stopColor="#819bb9" /></linearGradient></defs>
                <path d="M15 140V38L73 10V140Z" fill="url(#nikaBuildingGradient)" />
                <path d="M73 140V25L108 43V140Z" fill="#9eb2cc" />
                <path d="M22 47L66 27M22 67L66 47M22 87L66 67M22 107L66 87M22 127L66 107" stroke="#536d8d" strokeWidth="3" />
                <path d="M80 45L101 56M80 66L101 77M80 87L101 98M80 108L101 119" stroke="#526c8c" strokeWidth="3" />
                <g fill="#31516f"><path d="M29 52h11v12H29zM48 43h11v12H48zM29 73h11v12H29zM48 64h11v12H48zM29 94h11v12H29zM48 85h11v12H48zM29 115h11v12H29zM48 106h11v12H48zM84 52h10v12H84zM84 73h10v12H84zM84 94h10v12H84zM84 115h10v12H84z" /></g>
                <path d="M8 140h105" stroke="#d6e2f2" strokeWidth="4" />
              </svg>
            </div>
            <div className="board-content">
              <div className="board-meta"><span>آخرین اطلاعیه</span><span className="source">مدیریت</span></div>
              <div className="board-title">پیام‌ها و اطلاعیه‌های ساختمان</div>
              <div className="board-text">آخرین مطالب منتشرشده در تابلوی عمومی مجتمع در این قسمت نمایش داده می‌شوند.</div>
            </div>
          </div>
          <div className="board-bottom"><span>مطالب ساختمان نیکا</span><span>● ● ●</span></div>
        </div>
        <div className="tap-note">برای مشاهده پیام‌ها و اطلاعیه‌ها، اسلاید را لمس کنید</div>
      </article>
    </button>
  );
}

export default function DashboardPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const didSwipe = useRef(false);
  const { openOverlay } = useOverlay();

  const goTo = (index: number) => setActiveSlide((index + 4) % 4);
  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button:not(.slide-open), a, input, select")) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
    didSwipe.current = false;
  };
  const onPointerUp = (event: React.PointerEvent<HTMLElement>) => {
    if (!pointerStart.current) return;
    const dx = event.clientX - pointerStart.current.x;
    const dy = event.clientY - pointerStart.current.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      goTo(activeSlide + (dx < 0 ? 1 : -1));
      didSwipe.current = true;
    }
    pointerStart.current = null;
  };
  const slideClick = (open: () => void) => {
    if (didSwipe.current) { didSwipe.current = false; return; }
    open();
  };

  const slideDetails = [
    "گزارش صندوق شارژ ماهیانه، پرداخت‌های تأییدشده، معوقات و واحدهای بدهکار در این پنجره نمایش داده می‌شود.",
    "گزارش آبشاری صندوق مالکانه شامل منابع، پرداخت‌ها، هزینه‌های قطعی و موجودی فعلی در این پنجره نمایش داده می‌شود.",
    "تقویم شمسی ساختمان، تعطیلات و رویدادهای ثبت‌شده در این پنجره نمایش داده می‌شود.",
    "پیام‌ها و اطلاعیه‌های عمومی مجتمع در این پنجره نمایش داده می‌شوند.",
  ];

  const openMessages = () => openOverlay(
    "پیام کاربران",
    <div className="message-hub-actions">
      {[
        { label: "دریافتی", icon: Inbox, text: "صندوق پیام‌های دریافتی" },
        { label: "ارسالی", icon: Send, text: "صندوق پیام‌های ارسالی" },
        { label: "پیام جدید", icon: PenSquare, text: "ارسال پیام عمومی یا مدیریتی" },
      ].map(({ label, icon: Icon, text }) => (
        <button key={label} type="button" className="action-card" onClick={() => {
          if (label === "پیام جدید") {
            openOverlay("پیام جدید", <div className="message-hub-actions">
              {[
                { label: "عمومی", icon: Megaphone, text: "انتشار پیام در تابلوی عمومی ساختمان" },
                { label: "هیأت‌مدیره", icon: ShieldCheck, text: "ارسال پیام به هیأت‌مدیره" },
                { label: "مدیر اجرایی", icon: Building2, text: "ارسال پیام به مدیر اجرایی" },
              ].map(({ label: target, icon: TargetIcon, text: detail }) => (
                <button key={target} type="button" className="action-card" onClick={() => openOverlay(target, <PlaceholderPanel description={detail} />)}>
                  <TargetIcon /><span><strong>{target}</strong><small>{detail}</small></span>
                </button>
              ))}
            </div>);
          } else openOverlay(label, <PlaceholderPanel description={text} />);
        }}>
          <Icon /><span><strong>{label}</strong><small>{text}</small></span>
        </button>
      ))}
    </div>
  );

  const openShortcut = (label: string, description: string) => {
    if (label === "پیام کاربران") return openMessages();
    if (label === "مدیریت کاربران") return openOverlay(label, <UserManagementPanel />);
    openOverlay(label, <PlaceholderPanel description={description} />);
  };

  const openSlide = (index: number) => openOverlay(
    ["شارژ ماهیانه", "صندوق مالکانه", "تقویم ساختمان", "تابلوی ساختمان"][index],
    <PlaceholderPanel description={slideDetails[index]} />,
  );

  return (
    <>
      <section
        id="carousel"
        className="panel carousel legacy-carousel"
        aria-label="اسلایدهای داشبورد"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { pointerStart.current = null; }}
        onClickCapture={(event) => {
          if (didSwipe.current) { event.preventDefault(); event.stopPropagation(); didSwipe.current = false; }
        }}
      >
        <div className="track" style={{ transform: `translate3d(-${activeSlide * 100}%,0,0)` }}>
          <MonthlySlide onOpen={() => slideClick(() => openSlide(0))} />
          <OwnerSlide onOpen={() => slideClick(() => openSlide(1))} />
          <CalendarSlide onOpen={() => slideClick(() => openSlide(2))} />
          <BoardSlide onOpen={() => slideClick(() => openSlide(3))} />
        </div>
      </section>
      <div className="slide-controls">
        <button type="button" className="slide-arrow" aria-label="اسلاید قبلی" onClick={() => goTo(activeSlide - 1)}><ChevronLeft size={17} /></button>
        <div className="slide-dots" aria-label="انتخاب اسلاید">
          {[0, 1, 2, 3].map((index) => <button key={index} type="button" className={`slide-dot ${activeSlide === index ? "active" : ""}`} aria-label={`اسلاید ${index + 1}`} aria-current={activeSlide === index ? "true" : undefined} onClick={() => goTo(index)} />)}
        </div>
        <button type="button" className="slide-arrow" aria-label="اسلاید بعدی" onClick={() => goTo(activeSlide + 1)}><ChevronRight size={17} /></button>
      </div>

      <section className="categories is-manager" aria-label="دسترسی سریع">
        {shortcuts.map(({ label, icon: Icon, description }) => (
          <button key={label} type="button" className="category" onClick={() => openShortcut(label, description)}>
            <span className="cat-icon"><Icon /></span><span>{label}</span>
          </button>
        ))}
      </section>

      <div id="noticeHead" className="notice-head">
        <h2><Megaphone size={17} /> پیام کاربران</h2>
        <button type="button" onClick={openMessages}>نمایش همه</button>
      </div>
      <button id="noticeCard" type="button" className="notice" onClick={openMessages}>
        <div className="notice-meta"><span>پیام‌های عمومی کاربران</span><span className="notice-new">ساختمان نیکا</span></div>
        <div className="notice-title">پیام کاربران</div>
        <p className="notice-text">برای مشاهده پیام‌های عمومی، این بخش را لمس کنید.</p>
      </button>
    </>
  );
}
