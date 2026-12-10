"use client";

import { useCallback, useEffect, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock3, Image as ImageIcon, X } from "lucide-react";

type PendingPayment = {
  id: string;
  userId: string;
  fullName: string;
  unitNumber: string;
  amount: number;
  paymentDate: string;
  createdAt: string;
  reviewedAt: string | null;
  forMonth: string;
  trackingCode: string | null;
  receiptImageUrl: string | null;
  status: string;
};

type ApiResponse = { payments?: PendingPayment[]; error?: string };

const money = (value: number) => new Intl.NumberFormat("fa-IR").format(value);
const fa = (value: string | number) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const dateTime = (value: string | null | undefined) => {
  if (!value) return null;
  const normalized = value.includes("T") ? value : value.replace(" ", "T") + "Z";
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(date);
};

export default function ApprovePaymentsPage() {
  const [items, setItems] = useState<PendingPayment[]>([]);
  const [optimisticItems, removeOptimistically] = useOptimistic(
    items,
    (current, paymentId: string) => current.filter((item) => item.id !== paymentId)
  );
  const [, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [rejecting, setRejecting] = useState<PendingPayment | null>(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/payments/pending", { cache: "no-store" });
    const data = await response.json() as ApiResponse;
    if (!response.ok) throw new Error(data.error || "دریافت واریزی‌ها ناموفق بود");
    setItems(data.payments ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/payments/pending", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json() as ApiResponse;
        if (!response.ok) throw new Error(data.error || "دریافت واریزی‌ها ناموفق بود");
        if (active) setItems(data.payments ?? []);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "خطا در دریافت واریزی‌ها");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const approve = (payment: PendingPayment) => {
    if (busyId) return;
    startTransition(async () => {
      removeOptimistically(payment.id);
      setBusyId(payment.id);
      setError("");
      setNotice("");
      try {
        const response = await fetch(
          `/api/payments/${encodeURIComponent(payment.id)}/approve`,
          { method: "POST" }
        );
        const data = await response.json() as { error?: string };
        if (!response.ok) throw new Error(data.error || "تأیید واریزی انجام نشد");
        setNotice("واریزی با موفقیت تأیید شد.");
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "خطا در تأیید واریزی");
      } finally {
        setBusyId("");
      }
    });
  };

  const reject = () => {
    if (!rejecting || busyId || !reason.trim()) return;
    const payment = rejecting;
    startTransition(async () => {
      removeOptimistically(payment.id);
      setBusyId(payment.id);
      setError("");
      setNotice("");
      try {
        const response = await fetch(
          `/api/payments/${encodeURIComponent(payment.id)}/reject`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rejectionReason: reason.trim() }),
          }
        );
        const data = await response.json() as { error?: string };
        if (!response.ok) throw new Error(data.error || "رد واریزی انجام نشد");
        setRejecting(null);
        setReason("");
        setNotice("واریزی رد شد.");
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "خطا در رد واریزی");
      } finally {
        setBusyId("");
      }
    });
  };

  return (
    <section className="finance-approve-page" dir="rtl">
      <header className="finance-approve-heading">
        <Link href="/dashboard" aria-label="بازگشت به داشبورد">
          <ArrowRight size={19} />
        </Link>
        <div>
          <h1>تأیید واریزی‌ها</h1>
          <p>بررسی و تأیید پرداخت‌های ثبت‌شده توسط کاربران</p>
        </div>
        <span className="finance-approve-count">{fa(optimisticItems.length)} مورد</span>
      </header>

      {error && <p className="finance-approve-alert error" role="alert">{error}</p>}
      {notice && <p className="finance-approve-alert success">{notice}</p>}

      {loading ? (
        <div className="finance-approve-empty"><Clock3 size={22} /> در حال دریافت واریزی‌ها…</div>
      ) : optimisticItems.length === 0 ? (
        <div className="finance-approve-empty">
          <Check size={25} />
          <strong>واریزی در انتظار تأیید وجود ندارد.</strong>
          <span>همه پرداخت‌ها بررسی شده‌اند.</span>
        </div>
      ) : (
        <div className="finance-approve-list">
          {optimisticItems.map((payment) => (
            <article className="finance-approve-card" key={payment.id}>
              <div className="finance-approve-card-head">
                <div>
                  <h2>{payment.fullName}</h2>
                  <p>واحد {fa(payment.unitNumber)} · ماه {fa(payment.forMonth)}</p>
                </div>
                <span className="finance-approve-status">در انتظار تأیید</span>
              </div>

              <div className="finance-approve-details">
                <div><small>مبلغ</small><strong>{money(payment.amount)} تومان</strong></div>
                <div><small>تاریخ واریز</small><strong>{fa(payment.paymentDate)}</strong></div>
                <div><small>زمان ثبت در سامانه</small><strong>{dateTime(payment.createdAt) ?? "—"}</strong></div>
                {payment.reviewedAt && <div><small>زمان بررسی</small><strong>{dateTime(payment.reviewedAt)}</strong></div>}
                <div><small>کد رهگیری</small><strong>{payment.trackingCode ? fa(payment.trackingCode) : "ثبت نشده"}</strong></div>
              </div>

              {payment.receiptImageUrl ? (
                <a
                  className="finance-approve-receipt"
                  href={payment.receiptImageUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img src={payment.receiptImageUrl} alt={`رسید واریزی ${payment.fullName}`} />
                  <span><ImageIcon size={16} /> مشاهده تصویر رسید</span>
                </a>
              ) : (
                <div className="finance-approve-no-receipt"><ImageIcon size={17} /> تصویر رسید ثبت نشده است.</div>
              )}

              <div className="finance-approve-actions">
                <button type="button" className="approve" disabled={!!busyId} onClick={() => approve(payment)}>
                  <Check size={17} /> {busyId === payment.id ? "در حال ثبت…" : "تأیید"}
                </button>
                <button
                  type="button"
                  className="reject"
                  disabled={!!busyId}
                  onClick={() => { setRejecting(payment); setReason(""); setError(""); }}
                >
                  <X size={17} /> رد واریزی
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {rejecting && (
        <div className="finance-approve-backdrop" onClick={() => !busyId && setRejecting(null)}>
          <section
            className="finance-approve-modal"
            role="dialog"
            aria-modal="true"
            aria-label="دلیل رد واریزی"
            onClick={(event) => event.stopPropagation()}
          >
            <h2>رد واریزی</h2>
            <p>دلیل رد واریزی {rejecting.fullName}، واحد {fa(rejecting.unitNumber)} را وارد کنید.</p>
            <textarea
              autoFocus
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="مثلاً مبلغ یا تصویر رسید با اطلاعات پرداخت مطابقت ندارد…"
            />
            <div className="finance-approve-modal-actions">
              <button type="button" className="cancel" disabled={!!busyId} onClick={() => setRejecting(null)}>انصراف</button>
              <button type="button" className="reject" disabled={!!busyId || !reason.trim()} onClick={reject}>
                {busyId === rejecting.id ? "در حال ثبت…" : "ثبت رد واریزی"}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
