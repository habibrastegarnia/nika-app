import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { expenses, users } from "@/lib/db/schema";
export const dynamic = "force-dynamic";
const labels: Record<string,string> = {draft:"پیش‌نویس",pending_finance:"در انتظار تأیید مالی",pending_chair:"در انتظار تأیید رئیس",finalized:"نهایی‌شده",rejected:"ردشده"};
export default async function ExpensesPage() {
 const session=await getSession(); if(!session) redirect("/login");
 if(!(await checkPermission(session.userId,"register_expense"))) redirect("/dashboard");
 const db=getDb(); const user=await db.select({isTest:users.isTest}).from(users).where(eq(users.id,session.userId)).get(); if(!user) redirect("/login");
 const rows=await db.select().from(expenses).where(eq(expenses.isTest,user.isTest)).orderBy(desc(expenses.createdAt)).all();
 return <main dir="rtl" className="mx-auto w-full max-w-4xl space-y-5 p-4 text-slate-100">
  <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">هزینه‌های ساختمان</h1><p className="mt-1 text-sm text-slate-400">فهرست هزینه‌های ثبت‌شده</p></div><Link href="/finance/expenses/new" className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white">ثبت هزینه جدید</Link></header>
  {rows.length===0?<div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-slate-400">هنوز هزینه‌ای ثبت نشده است.</div>:<div className="space-y-3">{rows.map(x=><article key={x.id} className="rounded-2xl border border-white/10 bg-white/5 p-4"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold">{x.title}</h2><p className="mt-1 text-xs text-slate-400">{x.category}</p></div><strong className="text-emerald-300">{x.amount.toLocaleString("fa-IR")} تومان</strong></div><div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400"><span>صندوق: {x.fund==="owner"?"مالکانه":"جاری"}</span><span>وضعیت: {labels[x.status]??x.status}</span><span>تاریخ: {new Date(x.createdAt).toLocaleDateString("fa-IR")}</span></div></article>)}</div>}
 </main>;
}