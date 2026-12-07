"use client";

import {
  Wallet, CalendarDays, MessageSquare, ClipboardList, Users, BookOpen,
  Inbox, Send, PenSquare, ChevronLeft, ChevronRight, Building2,
  Megaphone, FileText, UserRound, Wrench, ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useOverlay } from "@/components/overlay-provider";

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

function FinanceSlide({ title, subtitle, icon: Icon, onOpen }: {
  title: string; subtitle: string; icon: typeof Wallet; onOpen: () => void;
}) {
  return (
    <button type="button" className="slide-open" onClick={onOpen} aria-label={`بازکردن ${title}`}>
      <div className="slide financial">
        <div className="slide-head">
          <div><div className="slide-title">{title}</div><div className="total">{subtitle}</div></div>
          <Icon size={23} strokeWidth={1.7} />
        </div>
        <div className="slide-body">
          <div className="donut-wrap">
            <svg className="donut" viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="47" fill="none" stroke="currentColor" strokeWidth="10" opacity=".12" />
              <circle cx="60" cy="60" r="47" fill="none" stroke="#7886d8" strokeWidth="10" strokeDasharray="92 295" strokeLinecap="round" transform="rotate(-90 60 60)" />
            </svg>
          </div>
          <div className="legend">
            <div className="fin-label">نمای کلی</div>
            <div className="page-empty">برای مشاهده جزئیات، این اسلاید را لمس کنید.</div>
          </div>
        </div>
      </div>
    </button>
  );
}

export default function DashboardPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const { openOverlay } = useOverlay();
  const slides = [
    { title: "شارژ ماهیانه", subtitle: "وضعیت پرداخت و بدهی واحدها", icon: Wallet, body: "گزارش صندوق شارژ ماهیانه، پرداخت‌های تأییدشده، معوقات و واحدهای بدهکار در این پنجره نمایش داده می‌شود." },
    { title: "صندوق مالکانه", subtitle: "وضعیت منابع و هزینه‌های مالکانه", icon: Building2, body: "موجودی صندوق مالکانه، اقساط، پرداخت‌ها و هزینه‌های قطعی در این پنجره نمایش داده می‌شود." },
    { title: "هزینه‌های ساختمان", subtitle: "گزارش دسته‌بندی هزینه‌ها", icon: ClipboardList, body: "گزارش هزینه‌های ثبت‌شده و دسته‌بندی آن‌ها از همین پنجره قابل مشاهده خواهد بود." },
  ];
  const current = slides[activeSlide];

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
          } else {
            openOverlay(label, <PlaceholderPanel description={text} />);
          }
        }}>
          <Icon /><span><strong>{label}</strong><small>{text}</small></span>
        </button>
      ))}
    </div>
  );

  const openShortcut = (label: string, description: string) => {
    if (label === "پیام کاربران") return openMessages();
    openOverlay(label, <PlaceholderPanel description={description} />);
  };

  return (
    <>
      <section id="carousel" className="panel carousel" aria-label="خلاصه وضعیت ساختمان">
        <div className="track" style={{ transform: `translateX(-${activeSlide * 100}%)` }}>
          <FinanceSlide title="شارژ ماهیانه" subtitle="گزارش صندوق شارژ ماهیانه" icon={Wallet} onOpen={() => openOverlay("شارژ ماهیانه", <PlaceholderPanel description={slides[0].body} />)} />
          <FinanceSlide title="صندوق مالکانه" subtitle="گزارش صندوق مالکانه" icon={Building2} onOpen={() => openOverlay("صندوق مالکانه", <PlaceholderPanel description={slides[1].body} />)} />
          <FinanceSlide title="هزینه‌های ساختمان" subtitle="گزارش دسته‌بندی هزینه‌ها" icon={ClipboardList} onOpen={() => openOverlay("هزینه‌های ساختمان", <PlaceholderPanel description={slides[2].body} />)} />
        </div>
        <div className="slide-controls">
          <button type="button" className="slide-arrow" aria-label="اسلاید قبلی" onClick={() => setActiveSlide((v) => (v + 2) % 3)}><ChevronLeft size={17} /></button>
          <div className="slide-dots">
            {[0, 1, 2].map((index) => <button key={index} type="button" className={`slide-dot ${activeSlide === index ? "active" : ""}`} aria-label={`اسلاید ${index + 1}`} onClick={() => setActiveSlide(index)} />)}
          </div>
          <button type="button" className="slide-arrow" aria-label="اسلاید بعدی" onClick={() => setActiveSlide((v) => (v + 1) % 3)}><ChevronRight size={17} /></button>
        </div>
      </section>

      <section className="categories is-manager" aria-label="دسترسی سریع">
        {shortcuts.map(({ label, icon: Icon, description }) => (
          <button key={label} type="button" className="category" onClick={() => openShortcut(label, description)}>
            <span className="cat-icon"><Icon /></span><span>{label}</span>
          </button>
        ))}
      </section>

      <div id="noticeHead" className="notice-head">
        <h2>تابلوی ساختمان</h2>
        <button type="button" onClick={() => openOverlay("تابلوی ساختمان", <PlaceholderPanel description="اطلاعیه‌ها و پیام‌های عمومی مجتمع در این پنجره نمایش داده می‌شوند." />)}>مشاهده همه</button>
      </div>
      <button id="noticeCard" type="button" className="notice" onClick={() => openOverlay("تابلوی ساختمان", <PlaceholderPanel description="اطلاعیه‌ها و پیام‌های عمومی مجتمع در این پنجره نمایش داده می‌شوند." />)}>
        <div className="notice-meta"><span>تابلوی عمومی</span><span className="notice-new">ساختمان نیکا</span></div>
        <div className="notice-title">پیام‌ها و اطلاعیه‌های ساختمان</div>
        <p className="notice-text">برای مشاهده اطلاعیه‌ها، این بخش را لمس کنید.</p>
      </button>
    </>
  );
}
