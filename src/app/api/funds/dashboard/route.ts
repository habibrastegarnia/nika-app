import { and, desc, eq, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import {
  chargeSettings,
  expenses,
  ownerChargeInstallments,
  ownerPayments,
  payments,
  units,
  users,
} from "@/lib/db/schema";

const categoryLabels: Record<string, string> = {
  utilities: "قبوض جاری",
  salaries: "حقوق و دستمزد",
  cleaning: "نظافت و نگهداری",
  maintenance: "تعمیرات و تأسیسات",
  repairs: "تعمیرات و تأسیسات",
  other: "سایر",
};
const categoryColors: Record<string, string> = {
  utilities: "#438bd8",
  salaries: "#269b75",
  cleaning: "#d9a441",
  maintenance: "#8a70c8",
  repairs: "#8a70c8",
  other: "#8792a4",
};

function jalaliToday() {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}
function jalaliYear(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-US-u-ca-persian", {
    timeZone: "Asia/Tehran",
    year: "numeric",
  }).format(parsed);
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    const [canView, canRegister, user] = await Promise.all([
      checkPermission(session.userId, "view_reports"),
      checkPermission(session.userId, "register_expense"),
      getDb().select().from(users).where(eq(users.id, session.userId)).get(),
    ]);
    if (!canView && !canRegister) return NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 });
    if (!user) return NextResponse.json({ error: "کاربر معتبر نیست" }, { status: 401 });

    const db = getDb();
    const isTest = user.isTest;
    const today = jalaliToday();
    const currentMonth = today.slice(0, 7);
    const [allUnits, settings, monthlyPayments, ownerPaid, allExpenses, installments] = await Promise.all([
      db.select().from(units).all(),
      db.select().from(chargeSettings).where(eq(chargeSettings.isTest, isTest)).orderBy(desc(chargeSettings.effectiveFrom)).all(),
      db.select().from(payments).where(and(eq(payments.isTest, isTest), eq(payments.fund, "current"), eq(payments.status, "approved"))).all(),
      db.select().from(ownerPayments).where(and(eq(ownerPayments.isTest, isTest), eq(ownerPayments.status, "approved"))).all(),
      db.select().from(expenses).where(and(eq(expenses.isTest, isTest), eq(expenses.status, "finalized"))).all(),
      db.select().from(ownerChargeInstallments).all(),
    ]);

    const currentExpenses = allExpenses.filter((expense) => expense.fund === "current");
    const ownerExpenses = allExpenses.filter((expense) => expense.fund === "owner");
    const currentExpenseTotal = currentExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const currentPaid = monthlyPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const ownerPaidTotal = ownerPaid.reduce((sum, payment) => sum + payment.amount, 0);
    const ownerExpenseTotal = ownerExpenses.reduce((sum, expense) => sum + expense.amount, 0);

    const categoryTotals = new Map<string, number>();
    for (const expense of currentExpenses) {
      const key = expense.category === "repairs" ? "maintenance" : expense.category;
      categoryTotals.set(key, (categoryTotals.get(key) ?? 0) + expense.amount);
    }
    const breakdown = Object.entries(categoryLabels)
      .filter(([key]) => key !== "repairs")
      .map(([category, label]) => {
        const amount = categoryTotals.get(category) ?? 0;
        return {
          category,
          label,
          amount,
          percent: currentExpenseTotal > 0 ? (amount / currentExpenseTotal) * 100 : 0,
          color: categoryColors[category],
        };
      });

    // بدهی شارژ ماهانه به خود واحد تعلق دارد؛ سابقه ساکنان در تعیین بدهکار نقشی ندارد.
    const monthlyDebt = new Map<string, number>();
    if (settings.length && allUnits.length) {
      const firstMonth = settings.reduce((min, setting) => setting.effectiveFrom.slice(0, 7) < min ? setting.effectiveFrom.slice(0, 7) : min, settings[0].effectiveFrom.slice(0, 7));
      const months: string[] = [];
      let [year, month] = firstMonth.split("-").map(Number);
      const [lastYear, lastMonth] = currentMonth.split("-").map(Number);
      while (year < lastYear || (year === lastYear && month <= lastMonth)) {
        const key = `${year}-${String(month).padStart(2, "0")}`;
        if (key < currentMonth || Number(today.slice(8, 10)) >= 5) months.push(key);
        if (++month === 13) { month = 1; year += 1; }
      }
      const paidByUnitMonth = new Map<string, number>();
      for (const payment of monthlyPayments) {
        const key = `${payment.unitId}|${payment.forMonth}`;
        paidByUnitMonth.set(key, (paidByUnitMonth.get(key) ?? 0) + payment.amount);
      }
      for (const monthKey of months) {
        const setting = settings.find((item) => item.effectiveFrom.slice(0, 7) <= monthKey);
        if (!setting) continue;
        for (const unit of allUnits) {
          const paid = paidByUnitMonth.get(`${unit.id}|${monthKey}`) ?? 0;
          const outstanding = Math.max(0, setting.monthlyCharge - paid);
          if (outstanding > 0) monthlyDebt.set(unit.id, (monthlyDebt.get(unit.id) ?? 0) + outstanding);
        }
      }
    }

    // اقساط مالکانه سررسیدگذشته نیز بدهی واحد محسوب می‌شوند.
    const ownerDebt = new Map<string, number>();
    const ownerPaymentsByInstallment = new Map<string, number>();
    for (const payment of ownerPaid) {
      if (!payment.installmentId) continue;
      ownerPaymentsByInstallment.set(payment.installmentId, (ownerPaymentsByInstallment.get(payment.installmentId) ?? 0) + payment.amount);
    }
    for (const installment of installments) {
      if (installment.dueDate > today) continue;
      const paid = ownerPaymentsByInstallment.get(installment.id) ?? 0;
      const outstanding = Math.max(0, installment.amount - paid);
      if (outstanding > 0) ownerDebt.set(installment.unitId, (ownerDebt.get(installment.unitId) ?? 0) + outstanding);
    }
    const unitNumbers = new Map(allUnits.map((unit) => [unit.id, unit.unitNumber]));
    const debtInfo = (debts: Map<string, number>) => {
      const unitIds = [...debts.keys()];
      return {
        count: unitIds.length,
        total: [...debts.values()].reduce((sum, amount) => sum + amount, 0),
        units: unitIds.map((id) => unitNumbers.get(id) ?? id).sort((a, b) => a.localeCompare(b, "fa")),
      };
    };

    return NextResponse.json({
      current: {
        balance: currentPaid - currentExpenseTotal,
        paymentsTotal: currentPaid,
        expensesTotal: currentExpenseTotal,
        breakdown,
        debt: debtInfo(monthlyDebt),
      },
      owner: {
        balance: ownerPaidTotal - ownerExpenseTotal,
        carryover: null,
        paymentsTotal: ownerPaidTotal,
        expensesTotal: ownerExpenseTotal,
        expenseDetails: ownerExpenses.map((expense) => ({
          title: expense.description?.trim() || expense.title,
          amount: expense.amount,
        })),
        debt: debtInfo(ownerDebt),
      },
    });
  } catch (error) {
    console.error("Dashboard fund report:", error);
    return NextResponse.json({ error: "دریافت گزارش صندوق‌ها انجام نشد." }, { status: 500 });
  }
}
