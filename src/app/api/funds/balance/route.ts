import {and,eq,sum} from "drizzle-orm";
import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth/session";
import {checkPermission} from "@/lib/auth/permissions";
import {getDb} from "@/lib/db";
import {expenses,ownerPayments,payments,users} from "@/lib/db/schema";
export async function GET(){try{
 const s=await getSession();if(!s)return NextResponse.json({error:"وارد نشده‌اید"},{status:401});
 const [view,register]=await Promise.all([checkPermission(s.userId,"view_reports"),checkPermission(s.userId,"register_expense")]);if(!view&&!register)return NextResponse.json({error:"دسترسی ندارید"},{status:403});
 const db=getDb();const u=await db.select({isTest:users.isTest}).from(users).where(eq(users.id,s.userId)).get();if(!u)return NextResponse.json({error:"کاربر معتبر نیست"},{status:401});const t=u.isTest;
 const [ci,oi,ce,oe]=await Promise.all([
 db.select({v:sum(payments.amount)}).from(payments).where(and(eq(payments.isTest,t),eq(payments.fund,"current"),eq(payments.status,"approved"))).get(),
 db.select({v:sum(ownerPayments.amount)}).from(ownerPayments).where(and(eq(ownerPayments.isTest,t),eq(ownerPayments.status,"approved"))).get(),
 db.select({v:sum(expenses.amount)}).from(expenses).where(and(eq(expenses.isTest,t),eq(expenses.fund,"current"),eq(expenses.status,"finalized"))).get(),
 db.select({v:sum(expenses.amount)}).from(expenses).where(and(eq(expenses.isTest,t),eq(expenses.fund,"owner"),eq(expenses.status,"finalized"))).get()
 ]);
 return NextResponse.json({current:Number(ci?.v??0)-Number(ce?.v??0),owner:Number(oi?.v??0)-Number(oe?.v??0)});
 }catch(e){console.error("Fund balance:",e);return NextResponse.json({error:"خطا در محاسبه موجودی صندوق‌ها"},{status:500});}}
