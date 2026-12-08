"use client";

import { useEffect, useRef, useState } from "react";
import {
  Wallet, CalendarDays, MessageSquare, ClipboardList, Users, BookOpen,
  Inbox, Send, PenSquare, ChevronLeft, ChevronRight, Building2, X,
} from "lucide-react";

type DialogState =
  | { kind: "messages" }
  | { kind: "info"; title: string; description: string }
  | null;

const shortcuts = [
  { label: "واحدها", icon: Users, description: "مشاهده واحدها و اطلاعات مالکیت و سکونت" },
  { label: "امور مالی", icon: Wallet, description: "صندوق شارژ ماهیانه و صندوق مالکانه" },
  { label: "تقویم", icon: CalendarDays, description: "تقویم شمسی و رویدادهای ساختمان" },
  { label: "پیام کاربران", icon: MessageSquare, description: "مدیریت پیام‌های کاربران" },
  { label: "درخواست‌ها", icon: ClipboardList, description: "ثبت و پیگیری درخواست‌های ساختمان" },
  { label: "مقررات", icon: BookOpen, description: "مشاهده مقررات و مصوبات ساختمان" },
];

const months = ["آذر ۱۴۰۵", "آبان ۱۴۰۵", "مهر ۱۴۰۵", "شهریور ۱۴۰۵"];
const money = (value: number) => new Intl.NumberFormat("fa-IR").format(value);

function FinanceSlide({ title, mode }: { title: string; mode: "monthly" | "owner" }) {
  const [month, setMonth] = useState(months[0]);
  const [selected, setSelected] = useState<"paid" | "unpaid">("paid");
  const isMonthly = mode === "monthly";
  const expected = isMonthly ? 32_000_000 : 320_000_000;
  const collected = isMonthly ? 24_000_000 : 192_000_000;
  const remaining = expected - collected;
  const percent = Math.round((collected / expected) * 100);
  const circumference = 2 * Math.PI * 48;
  const arc = circumference * percent / 100;

  return (
    <div className={`slide financial ${isMonthly ? "monthly-slide" : "owner-slide"}`}>
      <div className="slide-head">
        <div>
          <div className="slide-title">{title}</div>
          <div className="total">
            {isMonthly ? "وضعیت وصول شارژ ساختمان" : "گزارش صندوق مالکانه"}
          </div>
        </div>
        <div className="slide-tools">
          <span className="preview-tag">نمونه نمایشی</span>
          <select className="month" aria-label="انتخاب ماه" value={month} onChange={(e) => setMonth(e.target.value)}>
            {months.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
      </div>

      <div className="slide-body finance-body">
        <button
          type="button"
          className="donut-wrap finance-donut-button"
          aria-label="نمایش جزئیات وصول"
          onClick={() => setSelected(selected === "paid" ? "unpaid" : "paid")}
        >
          <svg className="donut" viewBox="0 0 120 120" role="img" aria-label={`وصول ${percent} درصد`}>
            <circle cx="60" cy="60" r="48" fill="none" stroke="rgba(210,222,245,.13)" strokeWidth="13" />
            <circle
              cx="60" cy="60" r="48" fill="none" stroke={selected === "paid" ? "#61dba1" : "#e6a05c"}
              strokeWidth="13" strokeLinecap="round"
              strokeDasharray={`${selected === "paid" ? arc : circumference - arc} ${circumference}`}
              transform="rotate(-90 60 60)"
              className="donut-progress"
            />
            <text x="60" y="56" textAnchor="middle" className="donut-number">{money(percent)}٪</text>
            <text x="60" y="72" textAnchor="middle" className="donut-caption">وصول</text>
          </svg>
        </button>

        {isMonthly ? (
          <div className="legend finance-legend">
            <div className="finance-total-line">
              <span>مبلغ مورد انتظار</span><strong>{money(expected)} تومان</strong>
            </div>
            <button type="button" className={`legend-row finance-row ${selected === "paid" ? "chosen" : ""}`} onClick={() => setSelected("paid")}>
              <span className="legend-dot paid-dot" />
              <span className="finance-label"><b>پرداخت‌شده</b><small>۲۴ واحد · نمونه</small></span>
              <strong className="legend-value">{money(collected)}</strong>
            </button>
            <button type="button" className={`legend-row finance-row ${selected === "unpaid" ? "chosen" : ""}`} onClick={() => setSelected("unpaid")}>
              <span className="legend-dot unpaid-dot" />
              <span className="finance-label"><b>باقی‌مانده</b><small>۸ واحد · نمونه</small></span>
              <strong className="legend-value">{money(remaining)}</strong>
            </button>
            <div className="finance-footnote">مبنای محاسبه: ۳۲ واحد × ۱ میلیون تومان</div>
          </div>
        ) : (
          <div className="owner-chart-wrap">
            <div className="owner-chart">
              <div className="owner-bar-group">
                <span className="owner-bar-value">{money(192)} م</span>
                <div className="owner-bar collected-bar" />
                <small>وصول‌شده</small>
              </div>
              <div className="owner-bar-group">
                <span className="owner-bar-value">{money(128)} م</span>
                <div className="owner-bar remaining-bar" />
                <small>باقی‌مانده</small>
              </div>
              <div className="owner-bar-group">
                <span className="owner-bar-value">{money(320)} م</span>
                <div className="owner-bar expected-bar" />
                <small>تعهد کل</small>
              </div>
              <div className="owner-ideal-line"><span>هدف کل</span></div>
            </div>
            <div className="owner-chart-note">مبنای تعهد: ۳۲ واحد × ۱۰ میلیون تومان · {month}</div>
          </div>
        )}
      </div>
      <div className="tap-note">اطلاعات این نمودار نمونه است و هنوز به گزارش مالی متصل نشده است.</div>
    </div>
  );
}

function CalendarSlide() {
  const [selectedDay, setSelectedDay] = useState(17);
  const days = Array.from({ length: 30 }, (_, index) => index + 1);
  return (
    <div className="slide calendar-slide">
      <div className="slide-head">
        <div>
          <div className="slide-title">تقویم</div>
          <div className="total">رویدادها و تعطیلات ساختمان · آذر ۱۴۰۵</div>
        </div>
        <span className="preview-tag">نمای ماه</span>
      </div>
      <div className="calendar-preview">
        <div className="calendar-weekdays">
          {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((day, i) => <span key={i}>{day}</span>)}
        </div>
        <div className="calendar-days">
          {days.map((day) => (
            <button
              type="button"
              key={day}
              className={`calendar-day ${day === 17 ? "today" : ""} ${selectedDay === day ? "selected" : ""}`}
              onClick={() => setSelectedDay(day)}
              aria-label={`روز ${money(day)} آذر`}
            >{money(day)}</button>
          ))}
        </div>
        <div className="calendar-selected">
          <CalendarDays size={16} />
          <span>{money(selectedDay)} آذر ۱۴۰۵</span>
          <small>{selectedDay === 17 ? "امروز" : "رویدادی برای نمایش ثبت نشده است"}</small>
        </div>
      </div>
    </div>
  );
}


const publicMessages = [
  { unit: "واحد ۱۰۱ · ساکن", time: "امروز، ۱۰:۲۵", title: "پیشنهاد برای فضای سبز", body: "اگر موافق باشید برای ورودی ساختمان چند گلدان مقاوم به سرما تهیه کنیم تا فضای ورودی زیباتر شود." },
  { unit: "واحد ۲۰۸ · مالک", time: "دیروز، ۱۸:۴۰", title: "تشکر از مدیریت", body: "از پیگیری و رسیدگی سریع به مشکل روشنایی پارکینگ سپاسگزارم." },
  { unit: "واحد ۱۱۵ · ساکن", time: "۲ روز قبل", title: "یادآوری نظافت", body: "لطفاً در صورت امکان برنامه نظافت راه‌پله‌ها اطلاع‌رسانی شود." },
  { unit: "واحد ۳۰۲ · مالک/ساکن", time: "۳ روز قبل", title: "جلسه ساختمان", body: "پیشنهاد می‌کنم زمان جلسه بعدی در تقویم ساختمان ثبت شود." },
];

function PublicMessageGallery({ onOpen }: { onOpen: (title: string, body: string) => void }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const move = (step: number) => setActive((current) => (current + step + publicMessages.length) % publicMessages.length);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % publicMessages.length), 8000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const interact = (step: number) => {
    setPaused(true);
    move(step);
  };

  return (
    <section id="noticeCard" className="notice" aria-label="پیام‌های عمومی">
      <div
        className="public-message-viewport"
        tabIndex={0}
        aria-label="گالری پیام‌های عمومی؛ برای جابه‌جایی از کلیدهای جهت‌دار استفاده کنید"
        onWheel={(event) => { event.preventDefault(); interact(event.deltaY >= 0 ? 1 : -1); }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowLeft") { event.preventDefault(); interact(1); }
          if (event.key === "ArrowUp" || event.key === "ArrowRight") { event.preventDefault(); interact(-1); }
        }}
        onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const endX = event.changedTouches[0]?.clientX;
          if (endX === undefined) return;
          const delta = endX - touchStartX.current;
          if (Math.abs(delta) > 35) interact(delta > 0 ? -1 : 1);
          touchStartX.current = null;
        }}
      >
        <div className="public-message-track">
          {publicMessages.map((message, index) => {
            const position = index === active ? "is-active"
              : index === (active - 1 + publicMessages.length) % publicMessages.length ? "is-previous"
              : index === (active + 1) % publicMessages.length ? "is-next" : "is-hidden";
            return (
              <div key={message.title} className={`public-message-item ${position}`}>
                <button
                  type="button"
                  className="public-message-open"
                  aria-label={`نمایش پیام: ${message.title}`}
                  onClick={() => {
                    setPaused(true);
                    if (index !== active) setActive(index);
                    else onOpen(message.title, message.body);
                  }}
                >
                  <span className="public-message-meta"><span>{message.unit}</span><span>{message.time}</span></span>
                  <strong>{message.title}</strong>
                  <span className="public-message-excerpt">{message.body}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <div className="notice-foot">
        <span>پیام {money(active + 1)} از {money(publicMessages.length)} · نمونه نمایشی</span>
        <button type="button" onClick={() => setPaused((value) => !value)}>{paused ? "ادامه پخش" : "توقف پخش"}</button>
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [dialog, setDialog] = useState<DialogState>(null);
  const touchStartX = useRef<number | null>(null);
  const moveSlide = (direction: number) => setActiveSlide((current) => (current + direction + 4) % 4);
  const openInfo = (title: string, description: string) => setDialog({ kind: "info", title, description });

  return (
    <>
      <section
        id="carousel"
        className="panel carousel"
        aria-label="خلاصه وضعیت ساختمان"
        onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const delta = event.changedTouches[0].clientX - touchStartX.current;
          if (Math.abs(delta) > 40) moveSlide(delta > 0 ? 1 : -1);
          touchStartX.current = null;
        }}
      >
        <div className="track" style={{ transform: `translateX(-${activeSlide * 100}%)` }}>
          <FinanceSlide title="شارژ ماهیانه" mode="monthly" />
          <FinanceSlide title="صندوق مالکانه" mode="owner" />
          <CalendarSlide />
          <div className="slide board">
            <div className="slide-head">
              <div>
                <div className="slide-title">تابلوی ساختمان</div>
                <div className="total">اطلاعیه‌ها و اخبار مجتمع</div>
              </div>
              <Building2 size={23} strokeWidth={1.7} />
            </div>
            <div className="slide-body">
              <div className="board-card">
                <div className="board-photo"><Building2 size={48} color="#dce8ff" strokeWidth={1.2} /></div>
                <div className="board-content">
                  <div className="board-meta"><span>تابلوی عمومی</span><span className="source">ساختمان نیکا</span></div>
                  <div className="board-title">پیام‌ها و اطلاعیه‌های ساختمان</div>
                  <div className="board-text">اطلاعیه‌های ساختمان پس از ثبت در این قسمت نمایش داده می‌شوند.</div>
                  <div className="board-bottom">
                    <span>هنوز اطلاعیه‌ای ثبت نشده است</span>
                    <button type="button" className="board-all" onClick={() => openInfo("تابلوی ساختمان", "بخش اطلاعیه‌های عمومی هنوز به اطلاعات سامانه متصل نشده است.")}>مشاهده</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="slide-controls">
          <button type="button" className="slide-arrow" aria-label="اسلاید قبلی" onClick={() => moveSlide(-1)}><ChevronLeft size={17} /></button>
          <div className="slide-dots">
            {[0, 1, 2, 3].map((index) => (
              <button key={index} type="button" className={`slide-dot ${activeSlide === index ? "active" : ""}`} aria-label={`اسلاید ${index + 1}`} aria-current={activeSlide === index ? "true" : undefined} onClick={() => setActiveSlide(index)} />
            ))}
          </div>
          <button type="button" className="slide-arrow" aria-label="اسلاید بعدی" onClick={() => moveSlide(1)}><ChevronRight size={17} /></button>
        </div>
      </section>

      <section className="categories is-manager" aria-label="دسترسی سریع">
        {shortcuts.map(({ label, icon: Icon, description }) => (
          <button key={label} type="button" className="category" onClick={() => label === "پیام کاربران" ? setDialog({ kind: "messages" }) : openInfo(label, description)}>
            <span className="cat-icon"><Icon /></span><span>{label}</span>
          </button>
        ))}
      </section>

      <div id="noticeHead" className="notice-head">
        <h2>پیام کاربران</h2>
        <button type="button" onClick={() => setDialog({ kind: "messages" })}>مشاهده پیام‌ها</button>
      </div>
      <section id="noticeCard" className="notice" aria-label="پیام‌های عمومی">
        <div className="page-empty">هنوز پیام عمومی برای نمایش وجود ندارد.</div>
      </section>

      {dialog && (
        <div className="modal-backdrop open" onClick={() => setDialog(null)} role="presentation">
          <section className="modal" role="dialog" aria-modal="true" aria-label={dialog.kind === "messages" ? "پیام کاربران" : dialog.title} onClick={(event) => event.stopPropagation()}>
            <div className="modal-top">
              <h3>{dialog.kind === "messages" ? "پیام کاربران" : dialog.title}</h3>
              <button type="button" className="close" aria-label="بستن" onClick={() => setDialog(null)}><X size={17} /></button>
            </div>
            {dialog.kind === "messages" ? (
              <div className="message-hub-actions">
                {[
                  { label: "دریافتی", icon: Inbox, description: "صندوق پیام‌های دریافتی" },
                  { label: "ارسالی", icon: Send, description: "صندوق پیام‌های ارسالی" },
                  { label: "پیام جدید", icon: PenSquare, description: "ارسال پیام عمومی یا مدیریتی" },
                ].map(({ label, icon: Icon, description }) => (
                  <button key={label} type="button" className="message-hub-action" onClick={() => openInfo(label, description)}>
                    <span className="message-hub-icon"><Icon /></span><strong>{label}</strong>
                  </button>
                ))}
              </div>
            ) : <div className="modal-content"><p>{dialog.description}</p></div>}
          </section>
        </div>
      )}
    </>
  );
}
