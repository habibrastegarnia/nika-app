"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Inbox, Send, Plus, X, Search, Check } from "lucide-react";

type MessageRow = { id: string; content: string; createdAt: string; isRead?: boolean; senderName?: string; recipientName?: string };
type Recipient = { id: string; fullName: string; unitNumber: string; recipientType?: string; role?: string };

const dateText = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" }).format(date);
};

export default function MessagesPage() {
  const [tab, setTab] = useState<"inbox" | "sent">("inbox");
  const [rows, setRows] = useState<MessageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [canSearchByUnit, setCanSearchByUnit] = useState(false);
  const [recipientId, setRecipientId] = useState("");
  const [content, setContent] = useState("");
  const [unitNumber, setUnitNumber] = useState("");
  const [recipientType, setRecipientType] = useState<"all" | "owner" | "resident">("all");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(tab === "inbox" ? "/api/messages/inbox" : "/api/messages/sent", { cache: "no-store" });
      const data = await response.json() as { error?: string; messages?: MessageRow[] };
      if (response.ok) setRows(data.messages ?? []);
      else setError(data.error ?? "دریافت پیام‌ها ناموفق بود");
    } catch { setError("خطا در ارتباط با سرور"); }
    finally { setLoading(false); }
  }, [tab]);

  useEffect(() => { void load(); }, [load]);

  const openCompose = async () => {
    setError("");
    setRecipientId("");
    setUnitNumber("");
    setRecipientType("all");
    setModal(true);
    try {
      const response = await fetch("/api/messages/recipients", { cache: "no-store" });
      const data = await response.json() as { error?: string; users?: Recipient[]; canSearchByUnit?: boolean };
      if (response.ok) { setRecipients(data.users ?? []); setCanSearchByUnit(Boolean(data.canSearchByUnit)); }
      else setError(data.error ?? "دریافت گیرندگان ناموفق بود");
    } catch { setError("دریافت گیرندگان ناموفق بود"); }
  };

  const searchUnit = async () => {
    if (!unitNumber.trim()) { setError("شماره واحد را وارد کنید"); return; }
    setError("");
    try {
      const query = new URLSearchParams({ unitNumber: unitNumber.trim() });
      if (recipientType !== "all") query.set("type", recipientType);
      const response = await fetch("/api/messages/recipients?" + query.toString(), { cache: "no-store" });
      const data = await response.json() as { error?: string; users?: Recipient[] };
      if (response.ok) { setRecipients(data.users ?? []); setRecipientId(""); }
      else setError(data.error ?? "جست‌وجو ناموفق بود");
    } catch { setError("جست‌وجو ناموفق بود"); }
  };

  const send = async () => {
    if (!recipientId || !content.trim()) { setError("گیرنده و متن پیام را انتخاب کنید"); return; }
    setSending(true); setError("");
    try {
      const response = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recipientId, content }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) { setError(data.error ?? "ارسال پیام ناموفق بود"); return; }
      setModal(false); setRecipientId(""); setContent(""); setTab("sent");
    } catch { setError("ارسال پیام ناموفق بود"); }
    finally { setSending(false); }
  };

  const markRead = async (id: string) => {
    const response = await fetch(`/api/messages/${id}/read`, { method: "PUT" });
    if (response.ok) setRows(current => current.map(row => row.id === id ? { ...row, isRead: true } : row));
  };

  return (
    <section className="messages-page">
      <div className="messages-page-head">
        <Link href="/dashboard" aria-label="بازگشت به خانه"><ArrowRight size={20} /></Link>
        <h2>پیام‌های مستقیم</h2>
        <button type="button" onClick={openCompose}><Plus size={18} /> پیام جدید</button>
      </div>
      <div className="messages-tabs">
        <button className={tab === "inbox" ? "active" : ""} onClick={() => setTab("inbox")}><Inbox size={17} /> دریافتی</button>
        <button className={tab === "sent" ? "active" : ""} onClick={() => setTab("sent")}><Send size={17} /> ارسالی</button>
      </div>
      {loading ? <p className="messages-empty">در حال دریافت پیام‌ها...</p> : rows.length === 0 ? <p className="messages-empty">پیامی برای نمایش وجود ندارد.</p> : (
        <div className="messages-list">
          {rows.map(row => <article className={row.isRead === false ? "message-item unread" : "message-item"} key={row.id}>
            <div className="message-item-top"><strong>{tab === "inbox" ? row.senderName : row.recipientName}</strong><time>{dateText(row.createdAt)}</time></div>
            <p>{row.content}</p>
            {tab === "inbox" && row.isRead === false && <button className="message-read" onClick={() => markRead(row.id)}><Check size={14} /> خواندم</button>}
          </article>)}
        </div>
      )}
      {modal && <div className="modal-backdrop open" onClick={() => setModal(false)}><section className="modal message-compose" role="dialog" aria-modal="true" onClick={event => event.stopPropagation()}>
        <div className="modal-top"><h3>ارسال پیام جدید</h3><button className="close" onClick={() => setModal(false)}><X size={17} /></button></div>
        <label>گیرنده</label>
        {canSearchByUnit && <div className="message-recipient-search">
          <input value={unitNumber} onChange={event => setUnitNumber(event.target.value)} placeholder="شماره واحد" />
          <select value={recipientType} onChange={event => setRecipientType(event.target.value as "all" | "owner" | "resident")} aria-label="نوع گیرنده">
            <option value="all">همه انواع</option>
            <option value="owner">مالک</option>
            <option value="resident">ساکن</option>
          </select>
          <button onClick={searchUnit} type="button"><Search size={16} /> جست‌وجو</button>
        </div>}
        <select value={recipientId} onChange={event => setRecipientId(event.target.value)}><option value="">انتخاب گیرنده</option>{recipients.map(user => <option key={user.id} value={user.id}>{user.fullName} — {user.recipientType ?? (user.role === "chairman" ? "رئیس هیئت‌مدیره" : user.role === "executive_manager" ? "مدیر اجرایی" : user.role === "financial_manager" ? "مدیر مالی" : "کاربر")} — واحد {user.unitNumber}</option>)}</select>
        <label>متن پیام</label><textarea rows={5} value={content} onChange={event => setContent(event.target.value)} placeholder="متن پیام را بنویسید..." />
        {error && <p className="messages-error">{error}</p>}
        <button className="message-send" disabled={sending} onClick={send}>{sending ? "در حال ارسال..." : "ارسال پیام"}</button>
      </section></div>}
      {error && !modal && <p className="messages-error">{error}</p>}
    </section>
  );
}
