"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Wallet, ImagePlus } from "lucide-react";

type Balances = { current: number; owner: number };
const categories = [
  { key: "utilities", label: "قبوض جاری (آب، برق، گاز)" },
  { key: "salaries", label: "حقوق و دستمزد (مدیر، سرایدار)" },
  { key: "maintenance", label: "سرویس و نگهداری تأسیسات (آسانسور)" },
  { key: "repairs", label: "تعمیرات" },
  { key: "cleaning", label: "نظافت ساختمان" },
  { key: "other", label: "سایر" },
];
const money = (value: number) => new Intl.NumberFormat("fa-IR").format(value);

export default function NewExpenseForm() {
  const router = useRouter();
  const [fund, setFund] = useState<"current" | "owner">("current");
  const [balances, setBalances] = useState<Balances | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(categories[0].key);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/funds/balance", { cache: "no-store" })
      .then(async r => { if (!r.ok) throw new Error(); return r.json() as Promise<Balances>; })
      .then(setBalances).catch(() => setBalances(null));
  }, []);

  function imageChange(file?: File) {
    setImage("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 500 * 1024) {
      setError("تصویر باید JPG، PNG یا WebP و حداکثر ۵۰۰ کیلوبایت باشد.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const normalized = amount.replace(/[۰-۹٠-٩]/g, digit => {
      const persian = "۰۱۲۳۴۵۶۷۸۹", arabic = "٠١٢٣٤٥٦٧٨٩";
      const index = persian.indexOf(digit);
      return String(index >= 0 ? index : arabic.indexOf(digit));
    }).replaceAll(",", "");
    const value = Number(normalized);
    if (!title.trim() || !Number.isSafeInteger(value) || value <= 0) {
      setError("عنوان و مبلغ معتبر را وارد کنید.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fund,
          category: fund === "current" ? category : undefined,
          title: title.trim(),
          description: description.trim(),
          amount: value,
          attachmentUrl: image || null,
        }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "ثبت هزینه انجام نشد");
      router.push("/finance/expenses");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ثبت هزینه");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="new-expense-page" dir="rtl">
      <header className="new-expense-heading">
        <Link href="/finance/expenses" aria-label="بازگشت به هزینه‌ها"><ArrowRight size={19}/></Link>
        <div><h1>ثبت هزینه جدید</h1><p>اطلاعات هزینه ساختمان را وارد کنید.</p></div>
      </header>

      <form onSubmit={submit} className="new-expense-form">
        <label className="new-expense-field"><span>صندوق</span>
          <select value={fund} onChange={e => setFund(e.target.value as "current" | "owner")}>
            <option value="current">صندوق جاری</option><option value="owner">صندوق مالکانه</option>
          </select>
        </label>

        <div className="new-expense-balance">
          <span><Wallet size={17}/> موجودی {fund === "current" ? "صندوق جاری" : "صندوق مالکانه"}</span>
          <strong>{balances ? money(balances[fund] ?? 0) + " تومان" : "در حال دریافت…"}</strong>
        </div>

        {fund === "current" && (
          <label className="new-expense-field"><span>دسته‌بندی هزینه</span>
            <select value={category} onChange={e => setCategory(e.target.value)}>
              {categories.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
            </select>
          </label>
        )}

        <label className="new-expense-field"><span>عنوان هزینه</span>
          <input value={title} onChange={e => setTitle(e.target.value)} required maxLength={160} placeholder="عنوان هزینه را وارد کنید"/>
        </label>
        <label className="new-expense-field"><span>شرح هزینه</span>
          <textarea value={description} onChange={e => setDescription(e.target.value)} rows={4} maxLength={3000} placeholder="توضیحات تکمیلی (اختیاری)"/>
        </label>
        <label className="new-expense-field"><span>مبلغ (تومان)</span>
          <input value={amount} onChange={e => setAmount(e.target.value)} inputMode="numeric" required placeholder="مبلغ را وارد کنید"/>
        </label>
        <label className="new-expense-field"><span>تصویر فاکتور (اختیاری)</span>
          <span className="new-expense-upload"><ImagePlus size={17}/> انتخاب تصویر <small>JPG، PNG یا WebP · حداکثر ۵۰۰ کیلوبایت</small><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => imageChange(e.target.files?.[0])}/></span>
        </label>
        {image && <p className="new-expense-image-ready">تصویر برای ثبت آماده است.</p>}
        {error && <p className="new-expense-error" role="alert">{error}</p>}
        <div className="new-expense-actions">
          <button type="submit" className="new-expense-submit" disabled={busy}>{busy ? "در حال ثبت…" : "ثبت هزینه"}</button>
          <Link href="/finance/expenses" className="new-expense-cancel">انصراف</Link>
        </div>
      </form>
    </section>
  );
}
