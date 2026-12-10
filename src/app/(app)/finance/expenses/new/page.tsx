import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import NewExpenseForm from "./NewExpenseForm";
export const dynamic="force-dynamic";
export default async function NewExpensePage(){const s=await getSession();if(!s)redirect("/login");if(!(await checkPermission(s.userId,"register_expense")))redirect("/dashboard");return <NewExpenseForm/>;}