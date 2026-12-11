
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
  kind,
  title,
  data,
}: {
  kind: "current" | "owner";
  title: string;
  data: any;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [showDebtors, setShowDebtors] = useState(false);
  const money = (value: number) => formatMoney(value);
  const rows = kind === "current" ? (data?.breakdown ?? []) : [];
  const totalExpenses = Number(data?.expensesTotal ?? 0);
  const circumference = 2 * Math.PI * 43;
  let offset = 0;
  const segments = rows.map((row: any) => {
    const length = totalExpenses > 0 ? (Number(row.amount) / totalExpenses) * circumference : 0;
    const segment = { ...row, length, offset };
    offset += length;
    return segment;
  });
  const ownerStages = [
    { label: "انتقالی سال قبل", value: data?.carryover, color: "#6485d8", detail: data?.carryover === null || data?.carryover === undefined ? "مبلغ انتقالی هنوز در سامانه ثبت نشده است." : money(data.carryover) },
    { label: "واریزی‌ها", value: Number(data?.paymentsTotal ?? 0), color: "#269b75", detail: "مجموع واریزی‌های تأییدشده صندوق مالکانه" },
    { label: "هزینه‌ها", value: Number(data?.expensesTotal ?? 0), color: "#d99a55", detail: "مجموع هزینه‌های قطعی صندوق مالکانه" },
    { label: "موجودی فعلی", value: Number(data?.balance ?? 0), color: "#8171c9", detail: "موجودی محاسبه‌شده بدون احتساب انتقالی ثبت‌نشده" },
  ];
  const maxValue = Math.max(1, ...ownerStages.map((stage) => Number(stage.value ?? 0)));
  const debtors: string[] = data?.debt?.units ?? [];

  return (
    <article className={`slide financial finance-${kind}`}>
      <div className="slide-head">
        <div>
          <div className="slide-title">{title}</div>
          <div className="total">{kind === "current" ? "تفکیک هزینه‌های قطعی صندوق جاری" : "گردش منابع صندوق مالکانه"}</div>
        </div>
        <Wallet size={23} strokeWidth={1.7} />
      </div>

      {kind === "current" ? (
        <div className="finance-current-content">
          <div className="finance-current-top">
            <div className="donut-wrap finance-donut-wrap">
              <svg className="donut finance-donut" viewBox="0 0 120 120" role="img" aria-label="سهم دسته‌های هزینه صندوق جاری">
                <circle cx="60" cy="60" r="43" fill="none" stroke="currentColor" strokeWidth="13" opacity=".12" />
                {segments.map((segment: any) => (
                  <circle key={segment.category} cx="60" cy="60" r="43" fill="none" stroke={segment.color} strokeWidth="13"
                    strokeDasharray={`${segment.length} ${circumference - segment.length}`}
                    strokeDashoffset={-segment.offset} transform="rotate(-90 60 60)" />
                ))}
                <text x="60" y="56" textAnchor="middle" fill="currentColor" fontSize="11">موجودی صندوق</text>
                <text x="60" y="72" textAnchor="middle" fill="currentColor" fontSize="10" fontWeight="700">
                  {data ? Number(data.balance ?? 0).toLocaleString("fa-IR") : "…"}
                </text>
              </svg>
            </div>
            <div className="finance-current-balance">
              <span>موجودی خالص</span>
              <strong>{data ? money(Number(data.balance ?? 0)) : "در حال دریافت…"}</strong>
              <small>مجموع هزینه قطعی: {money(totalExpenses)}</small>
            </div>
          </div>
          <div className="finance-legend">
            {rows.map((row: any) => (
              <div className="finance-legend-row" key={row.category}>
                <span className="finance-legend-name"><i style={{ background: row.color }} />{row.label}</span>
                <strong>{money(Number(row.amount ?? 0))}</strong>
                <small>{Number(row.percent ?? 0).toLocaleString("fa-IR", { maximumFractionDigits: 1 })}٪</small>
              </div>
            ))}
            {!rows.length && <div className="fin-detail">هنوز هزینه قطعی برای نمایش ثبت نشده است.</div>}
          </div>
        </div>
      ) : (
        <div className="owner-waterfall">
          <div className="owner-waterfall-chart">
            {ownerStages.map((stage, index) => {
              const amount = Number(stage.value ?? 0);
              const height = stage.value === null || stage.value === undefined ? 14 : Math.max(10, (amount / maxValue) * 112);
              return (
                <button type="button" key={stage.label}
                  className={`owner-stage ${selected === index ? "selected" : ""} ${stage.value == null ? "unknown" : ""}`}
                  onClick={() => setSelected(selected === index ? null : index)}
                  aria-pressed={selected === index}>
                  <span className="owner-stage-value">{stage.value == null ? "ثبت‌نشده" : amount.toLocaleString("fa-IR")}</span>
                  <span className="owner-stage-bar" style={{ height, background: stage.color }} />
                  <span className="owner-stage-label">{stage.label}</span>
                </button>
              );
            })}
          </div>
          <div className="owner-stage-detail">
            {selected === null ? "برای مشاهده جزئیات، هر ستون را لمس کنید." :
              selected === 2 && data?.expenseDetails?.length ? (
                <div className="owner-expense-details">
                  {data.expenseDetails.map((expense: any, index: number) => (
                    <div key={`${expense.title}-${index}`}><span>{expense.title}</span><strong>{money(Number(expense.amount ?? 0))}</strong></div>
                  ))}
                </div>
              ) : ownerStages[selected].detail}
          </div>
          <div className="owner-current-balance">
            <span>موجودی فعلی (بدون انتقالی سال قبل)</span>
            <strong>{data ? money(Number(data.balance ?? 0)) : "در حال دریافت…"}</strong>
          </div>
          <div className="owner-transfer-note">مبلغ انتقالی سال قبل در این نمودار جای مشخص دارد؛ فعلاً تا زمان تعیین محل ثبت، مقدار آن وارد محاسبات نشده است.</div>
        </div>
      )}

      <div className="finance-debt">
        <button type="button" className="finance-debt-toggle" onClick={() => setShowDebtors((value) => !value)} aria-expanded={showDebtors}>
          <Users size={16} />
          <span>واحدهای بدهکار</span>
          <strong>{Number(data?.debt?.count ?? 0).toLocaleString("fa-IR")} واحد</strong>
          <span className="finance-debt-action">{showDebtors ? "بستن" : "نمایش شماره واحدها"}</span>
        </button>
        {showDebtors && (
          <div className="finance-debt-units">
            {debtors.length ? debtors.map((unit) => <span key={unit}>واحد {unit}</span>) : <small>واحد بدهکاری وجود ندارد.</small>}
          </div>
        )}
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
  const [fundReport, setFundReport] = useState<{ current: any; owner: any } | null>(null);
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

    const loadFundReport = async () => {
      try {
        const response = await fetch("/api/funds/dashboard", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json() as { current?: unknown; owner?: unknown };
        if (!cancelled && data.current && data.owner) {
          setFundReport({ current: data.current, owner: data.owner });
        }
      } catch {
        if (!cancelled) setFundReport(null);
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
    void loadFundReport();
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
            kind="current"
            title="صندوق جاری"
            data={fundReport?.current ?? null}
          />

          <CalendarSlide />

          <FinanceSlide
            kind="owner"
            title="صندوق مالکانه"
            data={fundReport?.owner ?? null}
          />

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
                <button
                  key={post.id}
                  type="button"
                  className={`public-cycle-item ${position === 0 ? "active" : position === 1 ? "next" : "prev"}`}
                  onClick={() => setPublicIndex(index)}
                  aria-label={`نمایش پیام ${post.authorName}، واحد ${post.unitNumber}`}
                  aria-current={position === 0 ? "true" : undefined}
                >
                  <span className="public-cycle-author">{post.authorName} <span>واحد {post.unitNumber}</span></span>
                  <span className="public-cycle-message">{post.content}</span>
                </button>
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
