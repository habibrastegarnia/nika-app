
"use client";

import { useEffect, useRef, useState } from "react";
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
    label: "کاربران",
    icon: Users,
    description: "مدیریت اطلاعات و دسترسی کاربران ساختمان",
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
  subtitle,
  rows,
}: {
  title: string;
  subtitle: string;
  rows: { label: string; detail: string; color: string }[];
}) {
  return (
    <article className="slide financial">
      <div className="slide-head">
        <div>
          <div className="slide-title">{title}</div>
          <div className="total">{subtitle}</div>
        </div>
        <Wallet size={23} strokeWidth={1.7} />
      </div>

      <div className="slide-body">
        <div className="donut-wrap">
          <svg
            className="donut"
            viewBox="0 0 120 120"
            role="img"
            aria-label="نمودار وضعیت صندوق"
          >
            <circle
              cx="60"
              cy="60"
              r="47"
              fill="none"
              stroke="currentColor"
              strokeWidth="13"
              opacity=".13"
            />
            <text
              x="60"
              y="65"
              textAnchor="middle"
              fill="currentColor"
              fontSize="19"
              fontWeight="700"
            >
              —
            </text>
          </svg>
        </div>

        <div className="legend">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="fin-label">
                <span
                  className="legend-dot"
                  style={{ background: row.color, display: "inline-block", marginLeft: 5 }}
                />
                {row.label}
              </div>
              <div className="fin-percent">—</div>
              <div className="fin-detail">{row.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

function CalendarSlide() {
  const weekdays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
  const days = Array.from({ length: 30 }, (_, index) => index + 1);

  return (
    <article className="slide calendar">
      <div className="slide-head">
        <div>
          <div className="slide-title">تقویم ماهانه ساختمان</div>
          <div className="total">تقویم شمسی و رویدادهای ساختمان</div>
        </div>
        <CalendarDays size={23} strokeWidth={1.7} />
      </div>

      <div className="slide-body">
        <div className="page-calendar" aria-label="تقویم ماهانه">
          {weekdays.map((day) => (
            <span key={day} className="dow">
              {day}
            </span>
          ))}

          {days.map((day) => (
            <span key={day} className="day-cell">
              {day.toLocaleString("fa-IR")}
            </span>
          ))}
        </div>
      </div>

      <div className="tap-note">
        رویدادهای ساختمان در تقویم نمایش داده می‌شوند.
      </div>
    </article>
  );
}

function BoardSlide({
  onOpen,
}: {
  onOpen: () => void;
}) {
  return (
    <article className="slide board">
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
              اطلاعیه‌های عمومی ساختمان در این قسمت نمایش داده می‌شوند.
            </div>

            <div className="board-bottom">
              <span>مشاهده اطلاعیه‌های ثبت‌شده</span>
              <button
                type="button"
                className="board-all"
                onClick={onOpen}
              >
                مشاهده
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function DashboardPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [canManageUsers, setCanManageUsers] = useState(false);
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data: unknown) => {
        const roles = (data as { user?: { roles?: string[] } } | null)?.user?.roles ?? [];
        setCanManageUsers(roles.some((role) => [
          "system_admin", "chairman", "board_chairman", "board_member",
          "financial_manager", "executive_manager",
          "مدیر سامانه", "رئیس هیئت‌مدیره", "رئیس هیات‌مدیره",
          "عضو هیئت‌مدیره", "عضو هیات‌مدیره", "مدیر مالی", "مدیر اجرایی",
        ].includes(role)));
      })
      .catch(() => setCanManageUsers(false));
  }, []);
  const touchStartX = useRef<number | null>(null);

  const slideCount = 4;

  const moveSlide = (direction: number) => {
    setActiveSlide(
      (current) => (current + direction + slideCount) % slideCount
    );
  };

  const openInfo = (title: string, description: string) => {
    setDialog({ kind: "info", title, description });
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;

    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const distance = endX - touchStartX.current;

    if (Math.abs(distance) > 45) {
      moveSlide(distance > 0 ? 1 : -1);
    }

    touchStartX.current = null;
  };

  return (
    <>
      <section
        id="carousel"
        className="panel carousel"
        aria-label="خلاصه وضعیت ساختمان"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="track"
          style={{
            transform: `translateX(-${activeSlide * 100}%)`,
          }}
        >
          <FinanceSlide
            title="صندوق جاری"
            subtitle="وضعیت شارژ ماهیانه"
            rows={[
              {
                label: "وصول‌شده",
                detail: "مبالغ تأییدشده",
                color: "#16845b",
              },
              {
                label: "در انتظار تأیید",
                detail: "پرداخت‌های بررسی‌نشده",
                color: "#83b99a",
              },
              {
                label: "مانده پرداخت",
                detail: "وضعیت پرداخت واحدها",
                color: "#dce7e1",
              },
            ]}
          />

          <FinanceSlide
            title="صندوق مالکانه"
            subtitle="وضعیت منابع و هزینه‌ها"
            rows={[
              {
                label: "منابع صندوق",
                detail: "مبالغ تأمین‌شده",
                color: "#16845b",
              },
              {
                label: "هزینه‌ها",
                detail: "هزینه‌های قطعی",
                color: "#e8a65d",
              },
              {
                label: "مانده صندوق",
                detail: "موجودی فعلی",
                color: "#83b99a",
              },
            ]}
          />

          <CalendarSlide />

          <BoardSlide
            onOpen={() =>
              openInfo(
                "تابلوی ساختمان",
                "اطلاعیه‌های عمومی ساختمان در این بخش نمایش داده می‌شوند."
              )
            }
          />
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
            {Array.from({ length: slideCount }, (_, index) => (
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
        {shortcuts.filter(({ label }) => label !== "کاربران" || canManageUsers).map(({ label, icon: Icon, description }) => (
          <button
            key={label}
            type="button"
            className="category"
            onClick={() => {
              if (label === "کاربران") {
                window.location.assign("/users");
                return;
              }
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
                    onClick={() => openInfo(label, description)}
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
