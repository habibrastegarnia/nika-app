
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
  FileText,
  CheckCircle,
  Settings,
  Database,
  Wrench,
  Shield,
  X,
} from "lucide-react";

const formatMoney = (value: number) => value.toLocaleString("fa-IR") + " تومان";

type DialogState =
  | { kind: "messages" }
  | { kind: "info"; title: string; description: string }
  | null;

type DashboardShortcut = {
  permissionKey: string;
  label: string;
  icon: typeof FileText;
  path: string;
  description: string;
};

const shortcuts: DashboardShortcut[] = [
  { permissionKey: "approve_payments", label: "تأیید واریزی", icon: FileText, path: "/finance/approve", description: "بررسی و تأیید واریزی‌های کاربران" },
  { permissionKey: "register_expense", label: "ثبت هزینه", icon: Wallet, path: "/finance/expenses", description: "ثبت هزینه‌های ساختمان" },
  { permissionKey: "view_reports", label: "گزارش‌ها", icon: FileText, path: "/finance/reports", description: "مشاهده گزارش‌های مالی و مدیریتی" },
  { permissionKey: "manage_users", label: "مدیریت کاربران", icon: Users, path: "/users", description: "مدیریت اطلاعات کاربران ساختمان" },
  { permissionKey: "manage_units", label: "مدیریت واحدها", icon: FileText, path: "/units", description: "مدیریت واحدهای ساختمان" },
  { permissionKey: "charge_settings", label: "تنظیمات شارژ", icon: Settings, path: "/settings/charge", description: "تنظیمات شارژ ساختمان" },
  { permissionKey: "approve_expense_chair", label: "تأیید نهایی هزینه", icon: CheckCircle, path: "/finance/approve-final", description: "تأیید نهایی هزینه‌های ثبت‌شده" },
  { permissionKey: "backup", label: "پشتیبان‌گیری", icon: Database, path: "/backup", description: "مدیریت نسخه‌های پشتیبان" },
  { permissionKey: "manage_maintenance", label: "مدیریت تعمیرات", icon: Wrench, path: "/maintenance", description: "مدیریت امور تعمیر و نگهداری" },
];

function FinanceSlide({
  title,
  subtitle,
  rows,
  balance,
}: {
  title: string;
  subtitle: string;
  rows: { label: string; detail: string; color: string }[];
  balance: number | null;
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
              {balance === null ? "…" : balance.toLocaleString("fa-IR")}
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
              <div className="fin-percent">{balance === null ? "در حال دریافت…" : formatMoney(balance)}</div>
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
  content,
  canPost,
  draft,
  setDraft,
  onSubmit,
}: {
  onOpen: () => void;
  content: string;
  canPost: boolean;
  draft: string;
  setDraft: (value: string) => void;
  onSubmit: () => void;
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

            <div className="board-title">آخرین اطلاعیه ساختمان</div>

            <div className="board-text">
              {content || "هنوز اطلاعیه‌ای در تابلوی ساختمان ثبت نشده است."}
            </div>
            {canPost && (
              <div className="board-compose">
                <textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} placeholder="متن اطلاعیه جدید..." />
                <button type="button" onClick={onSubmit} disabled={!draft.trim()}>ثبت اطلاعیه</button>
              </div>
            )}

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
  const [permissionKeys, setPermissionKeys] = useState<string[]>([]);
  const [fundBalances, setFundBalances] = useState<{ current: number; owner: number } | null>(null);
  const [isChair, setIsChair] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [latestPost, setLatestPost] = useState("");
  const [postDraft, setPostDraft] = useState("");
  const [publicPosts, setPublicPosts] = useState<{ id: string; authorName: string; unitNumber: string; content: string }[]>([]);
  const [publicIndex, setPublicIndex] = useState(0);
  const [publicDraft, setPublicDraft] = useState("");
  const [noticeError, setNoticeError] = useState("");
  const pointerStart = useRef<{ x: number; y: number } | null>(null);

  const slideCount = 4;

  useEffect(() => {
    let cancelled = false;

    const loadDashboardAccess = async () => {
      try {
        const userResponse = await fetch("/api/auth/me", { cache: "no-store" });
        if (!userResponse.ok) return;
        const userData: {
          user?: {
            roles?: unknown;
          };
        } = await userResponse.json();
        const roles = Array.isArray(userData.user?.roles)
          ? userData.user.roles.filter(
              (role): role is string => typeof role === "string"
            )
          : [];

        const permissionResponse = await fetch("/api/permissions/me", { cache: "no-store" });
        if (!permissionResponse.ok) return;
        const permissionData: { permissions?: unknown } =
          await permissionResponse.json();
        const keys = Array.isArray(permissionData.permissions)
          ? permissionData.permissions.filter(
              (key): key is string => typeof key === "string"
            )
          : [];

        const chair = roles.some((role) =>
          ["chair", "chairman", "board_chairman"].includes(role)
        );

        if (!cancelled) {
          setPermissionKeys(keys);
          setIsChair(chair);
        }
      } catch {
        if (!cancelled) {
          setPermissionKeys([]);
          setIsChair(false);
        }
      }
    };

    const loadFundBalances = async () => {
      try {
        const response = await fetch("/api/funds/balance", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json() as { current?: unknown; owner?: unknown };
        if (!cancelled && typeof data.current === "number" && typeof data.owner === "number") {
          setFundBalances({ current: data.current, owner: data.owner });
        }
      } catch {
        if (!cancelled) setFundBalances(null);
      }
    };

    const loadPosts = async () => {
      try {
        const [boardResponse, publicResponse] = await Promise.all([
          fetch("/api/posts", { cache: "no-store" }),
          fetch("/api/public-posts", { cache: "no-store" }),
        ]);
        if (boardResponse.ok) {
          const data = await boardResponse.json() as { posts?: { content?: string }[] };
          if (!cancelled) setLatestPost(data.posts?.[0]?.content ?? "");
        }
        if (publicResponse.ok) {
          const data = await publicResponse.json() as { publicPosts?: { id: string; authorName: string; unitNumber: string; content: string }[] };
          if (!cancelled) setPublicPosts(data.publicPosts ?? []);
        }
      } catch { /* dashboard remains usable when feeds are unavailable */ }
    };
    void loadDashboardAccess();
    void loadFundBalances();
    void loadPosts();
    return () => { cancelled = true; };
  }, []);

  const dashboardShortcuts = shortcuts
    .filter((shortcut) => permissionKeys.includes(shortcut.permissionKey))
    .concat(
      isChair && permissionKeys.includes("manage_users")
        ? [{
            permissionKey: "manage_users",
            label: "مدیریت اختیارات",
            icon: Shield,
            path: "/settings/permissions",
            description: "مدیریت دسترسی و اختیارات کاربران",
          }]
        : []
    );

  const canPostNotice = permissionKeys.includes("manage_units") || permissionKeys.includes("register_expense");

  const submitBoardPost = async () => {
    if (!postDraft.trim()) return;
    setNoticeError("");
    const response = await fetch("/api/posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: postDraft }) });
    const data = await response.json() as { error?: string; post?: { content?: string } };
    if (!response.ok) { setNoticeError(data.error ?? "ثبت اطلاعیه ناموفق بود"); return; }
    setLatestPost(data.post?.content ?? postDraft);
    setPostDraft("");
  };

  const submitPublicPost = async () => {
    if (!publicDraft.trim()) return;
    setNoticeError("");
    const response = await fetch("/api/public-posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: publicDraft }) });
    const data = await response.json() as { error?: string; publicPost: { id: string; authorName: string; unitNumber: string; content: string } };
    if (!response.ok) { setNoticeError(data.error ?? "ثبت پیام ناموفق بود"); return; }
    setPublicPosts(current => [data.publicPost, ...current]);
    setPublicDraft("");
    setPublicIndex(0);
  };

  const visiblePublicPosts = publicPosts.slice(0, 3);
  const publicCount = Math.max(1, visiblePublicPosts.length);

  useEffect(() => {
    if (publicCount < 2) return;
    const timer = window.setInterval(() => {
      setPublicIndex((current) => (current + 1) % publicCount);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [publicCount]);

  const moveSlide = (direction: number) => {
    setActiveSlide(
      (current) => (current + direction + slideCount) % slideCount
    );
  };

  const openInfo = (title: string, description: string) => {
    setDialog({ kind: "info", title, description });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("button, a, textarea, input, select")) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLElement>) => {
    if (!pointerStart.current) return;

    const deltaX = event.clientX - pointerStart.current.x;
    const deltaY = event.clientY - pointerStart.current.y;
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      moveSlide(deltaX < 0 ? 1 : -1);
    }
    pointerStart.current = null;
  };

  const handlePointerCancel = () => {
    pointerStart.current = null;
  };

  return (
    <>
      <section
        id="carousel"
        className="panel carousel"
        aria-label="خلاصه وضعیت ساختمان"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <div
          className="track"
          style={{
            transform: `translateX(-${activeSlide * 100}%)`,
          }}
        >
          <FinanceSlide
            title="صندوق جاری"
            subtitle="موجودی خالص صندوق جاری"
            balance={fundBalances?.current ?? null}
            rows={[
              {
                label: "موجودی فعلی",
                detail: "واریزی‌های تأییدشده منهای هزینه‌های نهایی‌شده",
                color: "#16845b",
              },
            ]}
          />

          <FinanceSlide
            title="صندوق مالکانه"
            subtitle="موجودی خالص صندوق مالکانه"
            balance={fundBalances?.owner ?? null}
            rows={[
              {
                label: "موجودی فعلی",
                detail: "واریزی‌های تأییدشده منهای هزینه‌های نهایی‌شده",
                color: "#16845b",
              },
            ]}
          />

          <CalendarSlide />

          <BoardSlide
            onOpen={() => openInfo("تابلوی ساختمان", latestPost || "هنوز اطلاعیه‌ای ثبت نشده است.")}
            content={latestPost}
            canPost={canPostNotice}
            draft={postDraft}
            setDraft={setPostDraft}
            onSubmit={submitBoardPost}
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

      {dashboardShortcuts.length > 0 && (
        <section
          className="categories is-manager"
          aria-label="دسترسی سریع"
        >
          {dashboardShortcuts.map(({ permissionKey, label, icon: Icon, path }) => (
            <Link
              key={`${permissionKey}-${path}`}
              href={path}
              className="category"
            >
              <span className="cat-icon">
                <Icon />
              </span>
              <span>{label}</span>
            </Link>
          ))}
        </section>
      )}

      <div id="noticeHead" className="notice-head">
        <h2>پیام‌های عمومی کاربران</h2>
        <Link href="/messages/public">نمایش همه</Link>
      </div>

      <section id="noticeCard" className="notice public-feed" aria-label="پیام‌های عمومی کاربران">
        {publicPosts.length === 0 ? (
          <div className="page-empty">هنوز پیام عمومی برای نمایش وجود ندارد.</div>
        ) : (
          <div className="public-cycle">
            {visiblePublicPosts.map((post, index) => {
              const position = (index - publicIndex + publicCount) % publicCount;
              return (
                <article key={post.id} className={`public-cycle-item ${position === 0 ? "active" : position === 1 ? "next" : "prev"}`}>
                  <div className="public-cycle-author">{post.authorName} <span>واحد {post.unitNumber}</span></div>
                  <p>{post.content}</p>
                </article>
              );
            })}
            <div className="public-cycle-controls">
              <button type="button" onClick={() => setPublicIndex(i => (i + publicCount - 1) % publicCount)}>قبلی</button>
              <span>{publicIndex + 1} / {visiblePublicPosts.length}</span>
              <button type="button" onClick={() => setPublicIndex(i => (i + 1) % publicCount)}>بعدی</button>
            </div>
          </div>
        )}
        <div className="public-compose">
          <textarea rows={2} value={publicDraft} onChange={event => setPublicDraft(event.target.value)} placeholder="پیام عمومی خود را بنویسید..." />
          <button type="button" onClick={submitPublicPost} disabled={!publicDraft.trim()}>ثبت پیام</button>
        </div>
        {noticeError && <p className="messages-error">{noticeError}</p>}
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
