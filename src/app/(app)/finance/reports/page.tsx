import {redirect} from "next/navigation";
import {and,eq,sum} from "drizzle-orm";
import {getSession} from "@/lib/auth/session";
import {checkPermission} from "@/lib/auth/permissions";
import {getDb} from "@/lib/db";
import {expenses,ownerPayments,payments,users} from "@/lib/db/schema";
export const dynamic="force-dynamic";
const money=(n:number)=>n.toLocaleString("fa-IR")+" تومان";
export default async function FinanceReportsPage(){
 const s=await getSession();if(!s)redirect("/login");if(!(await checkPermission(s.userId,"view_reports")))redirect("/dashboard");
 const db=getDb();const u=await db.select({isTest:users.isTest}).from(users).where(eq(users.id,s.userId)).get();if(!u)redirect("/login");const t=u.isTest;
 const [ci,oi,ce,oe,allIncomeC,allIncomeO,allExpense]=await Promise.all([
 db.select({v:sum(payments.amount)}).from(payments).where(and(eq(payments.isTest,t),eq(payments.fund,"current"),eq(payments.status,"approved"))).get(),
 db.select({v:sum(ownerPayments.amount)}).from(ownerPayments).where(and(eq(ownerPayments.isTest,t),eq(ownerPayments.status,"approved"))).get(),
 db.select({v:sum(expenses.amount)}).from(expenses).where(and(eq(expenses.isTest,t),eq(expenses.fund,"current"),eq(expenses.status,"finalized"))).get(),
 db.select({v:sum(expenses.amount)}).from(expenses).where(and(eq(expenses.isTest,t),eq(expenses.fund,"owner"),eq(expenses.status,"finalized"))).get(),
 db.select({v:sum(payments.amount)}).from(payments).where(and(eq(payments.isTest,t),eq(payments.status,"approved"))).get(),
 db.select({v:sum(ownerPayments.amount)}).from(ownerPayments).where(and(eq(ownerPayments.isTest,t),eq(ownerPayments.status,"approved"))).get(),
 db.select({v:sum(expenses.amount)}).from(expenses).where(and(eq(expenses.isTest,t),eq(expenses.status,"finalized"))).get()
 ]);
 const cards=[["موجودی صندوق جاری",Number(ci?.v??0)-Number(ce?.v??0)],["موجودی صندوق مالکانه",Number(oi?.v??0)-Number(oe?.v??0)],["مجموع درآمدها (واریزی‌های تأییدشده)",Number(allIncomeC?.v??0)+Number(allIncomeO?.v??0)],["مجموع هزینه‌ها (هزینه‌های نهایی‌شده)",Number(allExpense?.v??0)] ] as const;
 return <main dir="rtl" className="mx-auto w-full max-w-4xl space-y-5 p-4 text-slate-100"><header><h1 className="text-2xl font-bold">گزارش‌های مالی</h1><p className="mt-1 text-sm text-slate-400">خلاصه درآمدها، هزینه‌ها و مانده صندوق‌ها</p></header><section className="grid gap-3 sm:grid-cols-2">{cards.map(([label,value])=><article key={label} className="rounded-2xl border border-white/10 bg-white/5 p-5"><p className="text-sm text-slate-400">{label}</p><p className="mt-3 text-xl font-bold text-emerald-300">{money(value)}</p></article>)}</section></main>;
}