import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { expenses, users } from "@/lib/db/schema";
import ExpensesListClient from "./ExpensesListClient";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await checkPermission(session.userId, "register_expense"))) redirect("/dashboard");

  const db = getDb();
  const currentUser = await db.select({ isTest: users.isTest }).from(users).where(eq(users.id, session.userId)).get();
  if (!currentUser) redirect("/login");

  const rows = await db
    .select({
      id: expenses.id,
      title: expenses.title,
      description: expenses.description,
      category: expenses.category,
      amount: expenses.amount,
      fund: expenses.fund,
      status: expenses.status,
      createdAt: expenses.createdAt,
      financeApprovedAt: expenses.financeApprovedAt,
      chairApprovedAt: expenses.chairApprovedAt,
      createdByName: users.fullName,
    })
    .from(expenses)
    .leftJoin(users, eq(expenses.createdBy, users.id))
    .where(eq(expenses.isTest, currentUser.isTest))
    .orderBy(desc(expenses.createdAt))
    .all();

  return <ExpensesListClient expenses={rows} />;
}
