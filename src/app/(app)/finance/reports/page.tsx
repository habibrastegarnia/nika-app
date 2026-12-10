import { redirect } from "next/navigation";
import { and, eq, sum } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { expenses, ownerPayments, payments, users } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

const money = (n: number) => n.toLocaleString("fa-IR") + " تومان";
const expenseCategories = [
  { key: "utilities", label: "قبوض جاری" },
  { key: "salaries", label: "حقوق و دستمزد" },
  { key: "maintenance", label: "سرویس و نگهداری" },
  { key: "repairs", label: "تعمیرات" },
  { key: "cleaning", label: "نظافت ساختمان" },
  { key: "other", label: "سایر" },
];

export default async function FinanceReportsPage() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (!(await checkPermission(s.userId, "view_reports"))) redirect("/dashboard");

  const db = getDb();
  const u = await db.select({ isTest: users.isTest }).from(users).where(eq(users.id, s.userId)).get();
  if (!u) redirect("/login");
  const t = u.isTest;

  const [ci, oi, ce, oe, allIncomeC, allIncomeO, allExpense, categoryRows] = await Promise.all([
    db.select({ v: sum(payments.amount) }).from(payments).where(and(eq(payments.isTest, t), eq(payments.fund, "current"), eq(payments.status, "approved"))).get(),
    db.select({ v: sum(ownerPayments.amount) }).from(ownerPayments).where(and(eq(ownerPayments.isTest, t), eq(ownerPayments.status, "approved"))).get(),
    db.select({ v: sum(expenses.amount) }).from(expenses).where(and(eq(expenses.isTest, t), eq(expenses.fund, "current"), eq(expenses.status, "finalized"))).get(),
    db.select({ v: sum(expenses.amount) }).from(expenses).where(and(eq(expenses.isTest, t), eq(expenses.fund, "owner"), eq(expenses.status, "finalized"))).get(),
    db.select({ v: sum(payments.amount) }).from(payments).where(and(eq(payments.isTest, t), eq(payments.status, "approved"))).get(),
    db.select({ v: sum(ownerPayments.amount) }).from(ownerPayments).where(and(eq(ownerPayments.isTest, t), eq(ownerPayments.status, "approved"))).get(),
    db.select({ v: sum(expenses.amount) }).from(expenses).where(and(eq(expenses.isTest, t), eq(expenses.status, "finalized"))).get(),
    db.select({ category: expenses.category, total: sum(expenses.amount) })
      .from(expenses)
      .where(and(eq(expenses.isTest, t), eq(expenses.fund, "current"), eq(expenses.status, "finalized")))
      .groupBy(expenses.category)
      .all(),
  ]);

  const cards = [
    ["موجودی صندوق جاری", Number(ci?.v ?? 0) - Number(ce?.v ?? 0)],
    ["موجودی صندوق مالکانه", Number(oi?.v ?? 0) - Number(oe?.v ?? 0)],
    ["مجموع درآمدها (واریزی‌های تأییدشده)", Number(allIncomeC?.v ?? 0) + Number(allIncomeO?.v ?? 0)],
    ["مجموع هزینه‌ها (هزینه‌های نهایی‌شده)", Number(allExpense?.v ?? 0)],
  ] as const;

  const totals = new Map(categoryRows.map(row => [row.category, Number(row.total ?? 0)]));
  const chartRows = expenseCategories.map(item => ({ ...item, amount: totals.get(item.key) ?? 0 }));
  const maxAmount = Math.max(1, ...chartRows.map(item => item.amount));
  const totalCurrentExpense = chartRows.reduce((total, item) => total + item.amount, 0);

  return (
    <main dir="rtl" className="mx-auto w-full max-w-4xl space-y-5 p-4 text-slate-100">
      <header><h1 className="text-2xl font-bold">گزارش‌های مالی</h1><p className="mt-1 text-sm text-slate-400">خلاصه درآمدها، هزینه‌ها و مانده صندوق‌ها</p></header>
      <section className="grid gap-3 sm:grid-cols-2">
        {cards.map(([label, value]) => <article key={label} className="rounded-2xl border border-white/10 bg-white/5 p-5"><p className="text-sm text-slate-400">{label}</p><p className="mt-3 text-xl font-bold text-emerald-300">{money(value)}</p></article>)}
      </section>
      <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><h2 className="text-base font-bold">توزیع هزینه‌های صندوق جاری</h2><p className="mt-1 text-xs text-slate-400">بر اساس هزینه‌های نهایی‌شده</p></div>
          <strong className="text-sm text-emerald-300">{money(totalCurrentExpense)}</strong>
        </div>
        <div className="space-y-4">
          {chartRows.map(item => (
            <div key={item.key}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-300">{item.label}</span>
                <strong className="text-slate-100">{money(item.amount)}</strong>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-700/70">
                <div className="h-full rounded-full bg-gradient-to-l from-blue-400 to-indigo-500" style={{ width: `${(item.amount / maxAmount) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
