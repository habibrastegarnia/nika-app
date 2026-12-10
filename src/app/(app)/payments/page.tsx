"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DatePicker from "react-multi-date-picker";
import MoneyInput from "@/components/MoneyInput";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, ImagePlus, XCircle } from "lucide-react";

type Unit = { id: string; unitNumber: string; resident: boolean; owner: boolean };
type Installment = { unitId: string; id: string; year: number; installmentNumber: number; amount: number; dueDate: string; paidStatus: string };
type History = { unitId: string; month?: string; installmentNumber?: number; amount: number; status: string; createdAt?: string; reviewedAt?: string | null; rejectionReason?: string | null };
type Data = { units: Unit[]; activeUnitId: string | null; tabs: {monthly:boolean;owner:boolean}; today:string; currentMonth:string; months:string[]; chargeSettings:{effectiveFrom:string;monthlyCharge:number}[]; installments:Installment[]; monthlyPayments:History[]; ownerPayments:History[] };
const fa=(v:number|string)=>String(v).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
const digits=(v:string)=>v.replace(/[۰-۹٠-٩]/g,d=>{const a="۰۱۲۳۴۵۶۷۸۹";const b="٠١٢٣٤٥٦٧٨٩";const i=a.indexOf(d);return String(i>=0?i:b.indexOf(d));});
const money=(v:number)=>new Intl.NumberFormat("fa-IR").format(v);
const monthLabel=(v:string)=>["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"][Number(v.slice(5,7))-1]||v;

const dateTime=(value?:string|null)=>{
 if(!value)return null;
 const normalized=value.includes("T")?value:value.replace(" ","T")+"Z";
 const date=new Date(normalized);
 if(Number.isNaN(date.getTime()))return value;
 return new Intl.DateTimeFormat("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(date);
};

export default function PaymentsPage(){
 const router=useRouter(); const [data,setData]=useState<Data|null>(null); const [tab,setTab]=useState<"monthly"|"owner">("monthly");
 const [unitId,setUnitId]=useState(""); const [month,setMonth]=useState(""); const [installmentId,setInstallmentId]=useState("");
 const [amount,setAmount]=useState(""); const [paymentDate,setPaymentDate]=useState(""); const [trackingCode,setTrackingCode]=useState("");
 const [receipt,setReceipt]=useState(""); const [receiptName,setReceiptName]=useState(""); const [error,setError]=useState(""); const [success,setSuccess]=useState(""); const [saving,setSaving]=useState(false);
 const load=useCallback(async()=>{const r=await fetch("/api/payments",{cache:"no-store"});const j=await r.json() as Data & {error?:string};if(!r.ok)throw new Error(j.error||"دریافت اطلاعات مالی ناموفق بود");const d=j;setData(d);setUnitId(old=>old&&d.units.some(u=>u.id===old&&(d.tabs.monthly?u.resident:u.owner))?old:(d.units.find(u=>d.tabs.monthly?u.resident:u.owner)?.id||""));setMonth(old=>old||d.currentMonth);setPaymentDate(old=>old||d.today);setTab(d.tabs.monthly?"monthly":"owner");},[]);
 useEffect(()=>{load().catch(e=>setError(e.message));},[load]);
 const unit=data?.units.find(u=>u.id===unitId);
 const installments=useMemo(()=>data?.installments.filter(i=>i.unitId===unitId&&i.year<=Number(data.currentMonth.slice(0,4))&&i.paidStatus==="unpaid")||[],[data,unitId]);
 const chosen=installments.find(i=>i.id===installmentId);
 const monthlyAmount=useMemo(()=>{if(!data)return 0;return [...data.chargeSettings].filter(s=>s.effectiveFrom<=month+"-31").sort((a,b)=>b.effectiveFrom.localeCompare(a.effectiveFrom))[0]?.monthlyCharge||0;},[data,month]);
 const upload=(file?:File)=>{setReceipt("");setReceiptName("");if(!file)return;if(!["image/jpeg","image/png"].includes(file.type)){setError("تصویر رسید باید JPG یا PNG باشد.");return;}if(file.size>512000){setError("حجم تصویر رسید نباید بیشتر از ۵۰۰ کیلوبایت باشد.");return;}const reader=new FileReader();reader.onload=()=>{setReceipt(String(reader.result||""));setReceiptName(file.name);setError("");};reader.onerror=()=>setError("خواندن تصویر رسید انجام نشد.");reader.readAsDataURL(file);};
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setError("");setSuccess("");setSaving(true);try{const r=await fetch("/api/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({fund:tab==="monthly"?"current":"owner",unitId,month,installmentId,amount:digits(amount),paymentDate:digits(paymentDate).replaceAll("/","-"),trackingCode,receiptImage:receipt})});const j=await r.json() as {error?:string};if(!r.ok)throw new Error(j.error||"ثبت واریزی انجام نشد");setSuccess("واریزی ثبت شد و در انتظار بررسی قرار گرفت.");setAmount("");setTrackingCode("");setReceipt("");setReceiptName("");setInstallmentId("");await load();}catch(e){setError(e instanceof Error?e.message:"خطا در ثبت واریزی");}finally{setSaving(false);}};
 if(!data)return <section className="payments-page"><div className="payments-loading">{error||"در حال دریافت اطلاعات مالی…"}</div></section>;
 if(!data.tabs.monthly&&!data.tabs.owner)return <section className="payments-page"><header className="payments-heading"><button onClick={()=>router.back()}><ArrowRight/></button><div><h1>ثبت واریزی</h1><p>این بخش برای حساب‌های مالک و ساکن فعال است.</p></div></header><div className="payments-empty">برای ثبت واریزی باید در واحدی مالک یا ساکن باشید.</div></section>;
 const monthly=data.monthlyPayments.filter(p=>p.unitId===unitId);
 const owner=data.ownerPayments.filter(p=>p.unitId===unitId);
 const firstChargeMonth=data.chargeSettings.length?data.chargeSettings.map(s=>s.effectiveFrom.slice(0,7)).sort()[0]:data.currentMonth;
 const expectedMonths=data.months.filter(m=>m>=firstChargeMonth&&m<=data.currentMonth);
 const coveredMonths=new Set(monthly.filter(p=>p.status==="approved"||p.status==="pending").map(p=>p.month));
 const debtMonths=expectedMonths.filter(m=>!coveredMonths.has(m));
 return <section className="payments-page" dir="rtl">
 <header className="payments-heading"><button onClick={()=>router.back()} aria-label="بازگشت"><ArrowRight/></button><div><h1>ثبت واریزی</h1><p>ثبت شارژ ماهیانه و شارژ مالکانه</p></div></header>
 {data.tabs.monthly&&data.tabs.owner&&<div className="payments-tabs"><button className={tab==="monthly"?"active":""} onClick={()=>{setTab("monthly");setUnitId(data.units.find(u=>u.resident)?.id||"");setError("");setSuccess("");}}>شارژ ماهیانه</button><button className={tab==="owner"?"active":""} onClick={()=>{setTab("owner");setUnitId(data.units.find(u=>u.owner)?.id||"");setError("");setSuccess("");}}>شارژ مالکانه</button></div>}
 {data.units.filter(u=>tab==="monthly"?u.resident:u.owner).length>1&&<label className="payments-field"><span>واحد</span><select value={unitId} onChange={e=>{setUnitId(e.target.value);setInstallmentId("");}}>{data.units.filter(u=>tab==="monthly"?u.resident:u.owner).map(u=><option key={u.id} value={u.id}>واحد {fa(u.unitNumber)}</option>)}</select></label>}
 {unit&&<div className="payments-status-card"><strong>وضعیت {tab==="monthly"?"شارژ ماهیانه":"شارژ مالکانه"} واحد {fa(unit.unitNumber)}</strong>{tab==="monthly"?<div className="payments-status-grid"><span className="paid"><CheckCircle2/> پرداخت‌شده: {fa(monthly.filter(p=>p.status==="approved").length)}</span><span className="pending"><Clock3/> در انتظار تأیید: {fa(monthly.filter(p=>p.status==="pending").length)}</span><span className="rejected"><XCircle/> بدهی: {fa(debtMonths.length)} ماه</span><small className="payments-debt-months">{debtMonths.length?debtMonths.map(monthLabel).join("، "):"بدهی معوقی ثبت نشده است."}</small></div>:<div className="payments-installment-history">{data.installments.filter(i=>i.unitId===unitId&&i.year<=Number(data.currentMonth.slice(0,4))).map(i=><div key={i.id}><span>قسط {fa(i.installmentNumber)} · {fa(i.year)}</span><b className={i.paidStatus==="approved"?"paid":i.paidStatus==="pending"?"pending":""}>{i.paidStatus==="approved"?"پرداخت‌شده":i.paidStatus==="pending"?"در انتظار تأیید":"پرداخت‌نشده"}</b></div>)}</div>}</div>}
 <form className="payments-form" onSubmit={submit}>
 {tab==="monthly"?<><label className="payments-field"><span>ماه شارژ</span><select required value={month} onChange={e=>setMonth(e.target.value)}>{data.months.map(m=><option key={m} value={m}>{fa(m.slice(0,4))+" · "+monthLabel(m)}</option>)}</select></label><div className="payments-amount-note">مبلغ مصوب این ماه: <strong>{money(monthlyAmount)} تومان</strong></div></>:<><label className="payments-field"><span>قسط پرداختی</span><select required value={installmentId} onChange={e=>{setInstallmentId(e.target.value);const i=installments.find(x=>x.id===e.target.value);if(i)setAmount(String(i.amount));}}><option value="">انتخاب قسط پرداخت‌نشده</option>{installments.filter(i=>!unitId||data.installments.some(x=>x.id===i.id&&x.paidStatus==="unpaid")).map(i=><option key={i.id} value={i.id}>سال {fa(i.year)} · قسط {fa(i.installmentNumber)} · {money(i.amount)} تومان</option>)}</select></label>{chosen&&<div className="payments-amount-note">مبلغ مصوب قسط: <strong>{money(chosen.amount)} تومان</strong></div>}</>}
 <label className="payments-field"><span>مبلغ واریزی (تومان)</span><MoneyInput required value={amount} onChange={setAmount} placeholder="مبلغ را وارد کنید"/></label>
 <label className="payments-field"><span>تاریخ واریز (شمسی)</span><div className="payments-date"><CalendarDays size={18}/><DatePicker calendar={persian} locale={persian_fa} value={paymentDate} maxDate={data.today} format="YYYY-MM-DD" inputClass="payments-date-input" calendarPosition="bottom-right" editable={false} onChange={date=>setPaymentDate(date?date.format("YYYY-MM-DD"):"")}/></div></label>
 <label className="payments-field"><span>کد رهگیری <small>اختیاری</small></span><input value={trackingCode} onChange={e=>setTrackingCode(e.target.value)} placeholder="کد رهگیری بانک"/></label>
 <label className="payments-field"><span>تصویر رسید <small>اختیاری · JPG/PNG تا ۵۰۰ کیلوبایت</small></span><label className="payments-upload"><ImagePlus size={19}/><span>{receiptName||"انتخاب تصویر رسید"}</span><input type="file" accept="image/jpeg,image/png" onChange={e=>upload(e.target.files?.[0])}/></label></label>
 {error&&<p className="payments-error">{error}</p>}{success&&<p className="payments-success">{success}</p>}
 <button className="payments-button" disabled={saving}>{saving?"در حال ثبت…":"ثبت واریزی"}</button></form>
 <div className="payments-history"><h2>سوابق واریزی {tab==="monthly"?"ماهانه":"مالکانه"}</h2>{(tab==="monthly"?monthly:owner).length===0?<p>هنوز واریزی ثبت نشده است.</p>:(tab==="monthly"?monthly:owner).map((p,i)=><div key={i}><span>{p.month?fa(p.month):"قسط "+fa(p.installmentNumber||"")} · {money(p.amount)} تومان</span><b className={p.status}>{p.status==="approved"?"تأییدشده":p.status==="pending"?"در انتظار تأیید":"ردشده"}</b>
 {p.createdAt&&<small>زمان ثبت: {dateTime(p.createdAt)}</small>}
 {p.reviewedAt&&<small>زمان تأیید/رد: {dateTime(p.reviewedAt)}</small>}
 {p.rejectionReason&&<small>دلیل رد: {p.rejectionReason}</small>}</div>)}</div>
 </section>;
}
