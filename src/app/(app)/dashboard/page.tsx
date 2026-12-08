
"use client";

import { useRef, useState } from "react";
import {
  Wallet,
  CalendarDays,
  MessageSquare,
  ClipboardList,
  Users,
  BookOpen,
  Inbox,
  Send,
  PenSquare,
  ChevronLeft,
  ChevronRight,
  Building2,
  X,
} from "lucide-react";

type DialogState =
  | { kind: "messages" }
  | { kind: "info"; title: string; description: string }
  | null;

const shortcuts = [
  {
    label: "واحدها",
    icon: Users,
    description: "مشاهده واحدها و اطلاعات مالکیت و سکونت",
  },
  {
    label: "امور مالی",
    icon: Wallet,
    description: "صندوق شارژ ماهیانه و صندوق مالکانه",
  },
  {
    label: "تقویم",
    icon: CalendarDays,
    description: "تقویم شمسی و رویدادهای ساختمان",
  },
  {
    label: "پیام کاربران",
    icon: MessageSquare,
    description: "مدیریت پیام‌های کاربران",
  },
  {
    label: "درخواست‌ها",
    icon: ClipboardList,
    description: "ثبت و پیگیری درخواست‌های ساختمان",
  },
  {
    label: "مقررات",
    icon: BookOpen,
    description: "مشاهده مقررات و مصوبات ساختمان",
  },
];

function FinanceSlide({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="slide financial">
      <div className="slide-head">
        <div>
          <div className="slide-title">{title}</div>
          <div className="total">گزارش وضعیت صندوق</div>
        </div>
        <Wallet size={23} strokeWidth={1.7} />
      </div>

      <div className="slide-body">
        <div className="donut-wrap">
          <svg className="donut" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="47"
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              opacity=".12"
            />
          </svg>
        </div>

        <div className="legend">
          <div className="page-empty">
            {description}
            <br />
            اطلاعات پس از اتصال گزارش مالی نمایش داده می‌شود.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [dialog, setDialog] = useState<DialogState>(null);
  const touchStartX = useRef<number | null>(null);

  const moveSlide = (direction: number) => {
    setActiveSlide((current) => (current + direction + 4) % 4);
  };

  const openInfo = (title: string, description: string) => {
    setDialog({ kind: "info", title, description });
  };

  return (
    <>
      <section
        id="carousel"
        className="panel carousel"
        aria-label="خلاصه وضعیت ساختمان"
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const delta = event.changedTouches[0].clientX - touchStartX.current;
          if (Math.abs(delta) > 40) moveSlide(delta > 0 ? 1 : -1);
          touchStartX.current = null;
        }}
      >
        <div
          className="track"
          style={{
            transform: `translateX(-${activeSlide * 100}%)`,
          }}
        >
          <FinanceSlide
            title="شارژ ماهیانه"
            description="گزارش صندوق شارژ ماهیانه هنوز به اطلاعات مالی متصل نشده است."
          />

          <FinanceSlide
            title="صندوق مالکانه"
            description="گزارش صندوق مالکانه هنوز به اطلاعات مالی متصل نشده است."
          />

          <div className="slide calendar-slide">
            <div className="slide-head">
              <div>
                <div className="slide-title">تقویم</div>
                <div className="total">رویدادها و مناسبت‌های ساختمان</div>
              </div>
              <CalendarDays size={23} strokeWidth={1.7} />
            </div>
            <div className="slide-body">
              <div className="calendar-placeholder">
                <CalendarDays size={38} strokeWidth={1.4} />
                <strong>تقویم شمسی ساختمان</strong>
                <span>رویدادها و تعطیلات پس از اتصال بخش تقویم نمایش داده می‌شوند.</span>
              </div>
            </div>
          </div>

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
                <div className="board-photo">
                  <Building2
                    size={48}
                    color="#dce8ff"
                    strokeWidth={1.2}
                  />
                </div>

                <div className="board-content">
                  <div className="board-meta">
                    <span>تابلوی عمومی</span>
                    <span className="source">ساختمان نیکا</span>
                  </div>

                  <div className="board-title">
                    پیام‌ها و اطلاعیه‌های ساختمان
                  </div>

                  <div className="board-text">
                    اطلاعیه‌های ساختمان پس از ثبت در این قسمت نمایش داده می‌شوند.
                  </div>

                  <div className="board-bottom">
                    <span>هنوز اطلاعیه‌ای ثبت نشده است</span>
                    <button
                      type="button"
                      className="board-all"
                      onClick={() =>
                        openInfo(
                          "تابلوی ساختمان",
                          "بخش اطلاعیه‌های عمومی هنوز به اطلاعات سامانه متصل نشده است."
                        )
                      }
                    >
                      مشاهده
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="slide-controls">
          <button
            type="button"
            className="slide-arrow"
            aria-label="اسلاید قبلی"
            onClick={() => moveSlide(-1)}
          >
            <ChevronLeft size={17} />
          </button>

          <div className="slide-dots">
            {[0, 1, 2, 3].map((index) => (
              <button
                key={index}
                type="button"
                className={`slide-dot ${
                  activeSlide === index ? "active" : ""
                }`}
                aria-label={`اسلاید ${index + 1}`}
                aria-current={
                  activeSlide === index ? "true" : undefined
                }
                onClick={() => setActiveSlide(index)}
              />
            ))}
          </div>

          <button
            type="button"
            className="slide-arrow"
            aria-label="اسلاید بعدی"
            onClick={() => moveSlide(1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </section>

      <section
        className="categories is-manager"
        aria-label="دسترسی سریع"
      >
        {shortcuts.map(({ label, icon: Icon, description }) => (
          <button
            key={label}
            type="button"
            className="category"
            onClick={() => {
              if (label === "پیام کاربران") {
                setDialog({ kind: "messages" });
              } else {
                openInfo(label, description);
              }
            }}
          >
            <span className="cat-icon">
              <Icon />
            </span>
            <span>{label}</span>
          </button>
        ))}
      </section>

      <div id="noticeHead" className="notice-head">
        <h2>پیام کاربران</h2>
        <button
          type="button"
          onClick={() => setDialog({ kind: "messages" })}
        >
          مشاهده پیام‌ها
        </button>
      </div>

      <section
        id="noticeCard"
        className="notice"
        aria-label="پیام‌های عمومی"
      >
        <div className="page-empty">
          هنوز پیام عمومی برای نمایش وجود ندارد.
        </div>
      </section>

      {dialog && (
        <div
          className="modal-backdrop open"
          onClick={() => setDialog(null)}
          role="presentation"
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={
              dialog.kind === "messages"
                ? "پیام کاربران"
                : dialog.title
            }
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-top">
              <h3>
                {dialog.kind === "messages"
                  ? "پیام کاربران"
                  : dialog.title}
              </h3>

              <button
                type="button"
                className="close"
                aria-label="بستن"
                onClick={() => setDialog(null)}
              >
                <X size={17} />
              </button>
            </div>

            {dialog.kind === "messages" ? (
              <div className="message-hub-actions">
                {[
                  {
                    label: "دریافتی",
                    icon: Inbox,
                    description: "صندوق پیام‌های دریافتی",
                  },
                  {
                    label: "ارسالی",
                    icon: Send,
                    description: "صندوق پیام‌های ارسالی",
                  },
                  {
                    label: "پیام جدید",
                    icon: PenSquare,
                    description: "ارسال پیام عمومی یا مدیریتی",
                  },
                ].map(({ label, icon: Icon, description }) => (
                  <button
                    key={label}
                    type="button"
                    className="message-hub-action"
                    onClick={() =>
                      openInfo(label, description)
                    }
                  >
                    <span className="message-hub-icon">
                      <Icon />
                    </span>
                    <strong>{label}</strong>
                  </button>
                ))}
              </div>
            ) : (
              <div className="modal-content">
                <p>{dialog.description}</p>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
