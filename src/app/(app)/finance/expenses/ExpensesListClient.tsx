"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Plus, Search, RefreshCw, ReceiptText, Clock3, CheckCircle2 } from "lucide-react";

type Expense = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  amount: number;
  fund: string;
  status: string;
  createdAt: string;
  financeApprovedAt: string | null;
  chairApprovedAt: string | null;
  createdByName: string | null;
};

const categoryLabels: Record<string, string> = {
  utilities: "قبوض جاری (آب، برق، گاز)",
  salaries: "حقوق و دستمزد (مدیر، سرایدار)",
  maintenance: "سرویس و نگهداری تأسیسات",
  repairs: "تعمیرات",
  cleaning: "نظافت ساختمان",
  other: "سایر",
};
const statusLabels: Record<string, string> = {
  draft: "پیش‌نویس",
  pending_finance: "در انتظار تأیید مالی",
  pending_chair: "در انتظار تأیید رئیس",
  finalized: "تأییدشده",
  rejected: "ردشده",
};
const money = (value: number) => new Intl.NumberFormat("fa-IR").format(value);
const fa = (value: number) => String(value).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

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

export default function ExpensesListClient({ expenses }: { expenses: Expense[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const pending = expenses.filter(x => x.status === "pending_finance" || x.status === "pending_chair").length;
  const approved = expenses.filter(x => x.status === "finalized").length;
  const filtered = useMemo(() => expenses.filter(x => {
    const term = search.trim().toLocaleLowerCase();
    const category = x.fund === "owner" ? "" : categoryLabels[x.category] ?? x.category;
    const matches = !term || [x.description ?? "", x.title, category, x.createdByName ?? "", x.fund === "owner" ? "مالکانه" : "جاری", statusLabels[x.status] ?? x.status].some(v => v.toLocaleLowerCase().includes(term));
    return matches && (filter === "all" || (filter === "pending" ? x.status === "pending_finance" || x.status === "pending_chair" : x.status === "finalized"));
  }), [expenses, search, filter]);

  return (
    <section className="expenses-page" dir="rtl">
      <header className="expenses-heading">
        <Link href="/dashboard" aria-label="بازگشت به داشبورد"><ArrowRight size={19}/></Link>
        <div className="expenses-heading-copy"><h1>هزینه‌های ساختمان</h1><p>مدیریت و پیگیری هزینه‌های ثبت‌شده</p></div>
        <button type="button" onClick={() => router.refresh()} aria-label="تازه‌سازی" title="تازه‌سازی"><RefreshCw size={18}/></button>
      </header>
      <div className="expenses-stats">
        <button type="button" className={filter === "all" ? "selected" : ""} onClick={() => setFilter("all")}><span><ReceiptText size={16}/> کل هزینه‌ها</span><strong>{fa(expenses.length)}</strong></button>
        <button type="button" className={filter === "pending" ? "selected" : ""} onClick={() => setFilter("pending")}><span><Clock3 size={16}/> در انتظار تأیید</span><strong>{fa(pending)}</strong></button>
        <button type="button" className={filter === "approved" ? "selected" : ""} onClick={() => setFilter("approved")}><span><CheckCircle2 size={16}/> تأییدشده</span><strong>{fa(approved)}</strong></button>
      </div>
      <button type="button" className="expenses-primary" onClick={() => router.push("/finance/expenses/new")}><Plus size={19}/> ثبت هزینه جدید</button>
      <div className="expenses-search"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="جستجوی شرح، دسته‌بندی یا ثبت‌کننده…"/></div>
      {filtered.length === 0 ? (
        <div className="expenses-empty"><ReceiptText size={25}/><strong>{expenses.length ? "هزینه‌ای با این مشخصات پیدا نشد." : "هنوز هزینه‌ای ثبت نشده است."}</strong><span>هزینه‌های ثبت‌شده در این بخش نمایش داده می‌شوند.</span></div>
      ) : (
        <div className="expenses-list">
          {filtered.map(item => (
            <article className="expense-capsule" key={item.id}>
              <div className="expense-capsule-fund"><strong>{item.fund === "owner" ? "مالکانه" : "جاری"}</strong><span>صندوق</span></div>
              <div className="expense-capsule-main">
                <div className="expense-capsule-title"><strong>{item.description || (item.fund === "owner" ? "هزینه صندوق مالکانه" : categoryLabels[item.category] ?? item.title)}</strong><span className={"expense-status " + (item.status === "finalized" ? "approved" : item.status === "rejected" ? "rejected" : "pending")}>{statusLabels[item.status] ?? item.status}</span></div>
                <div className="expense-capsule-meta">
                  {item.fund === "current" && <span>{categoryLabels[item.category] ?? item.category}</span>}
                  <span>{item.createdByName ? "ثبت‌کننده: " + item.createdByName : "هزینه ساختمان"}</span>
                  <span>زمان ثبت: {dateTime(item.createdAt)}</span>
                  {item.financeApprovedAt && <span>تأیید مالی: {dateTime(item.financeApprovedAt)}</span>}
                  {item.chairApprovedAt && <span>تأیید نهایی: {dateTime(item.chairApprovedAt)}</span>}
                </div>
                <strong className="expense-amount">{money(item.amount)} <small>تومان</small></strong>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
