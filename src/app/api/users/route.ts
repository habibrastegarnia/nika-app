import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getSessionWithUser } from "@/lib/auth/session";
import { getUserRoles } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { users, units, userRoles, unitOwnerships, unitResidencies, payments, ownerPayments } from "@/lib/db/schema";

const today=()=>new Date().toISOString().slice(0,10);
const yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return d.toISOString().slice(0,10);};
const active=(start:string,end:string|null)=>start<=today()&&(!end||end>=today());
const digits=(v:string)=>v.replace(/[۰-۹٠-٩]/g,d=>{const f="۰۱۲۳۴۵۶۷۸۹",a="٠١٢٣٤٥٦٧٨٩";const n=f.indexOf(d);return String(n>=0?n:a.indexOf(d));});
const roleSet=new Set(["owner","resident","chairman","board_member","financial_manager","executive_manager","caretaker"]);
const writeRoles=new Set(["chairman","board_chairman","users.manage","مدیر سامانه","system_admin"]);
const readRoles=new Set(["chairman","board_chairman","users.manage","مدیر سامانه","system_admin","executive_manager","financial_manager"]);
async function access(write=false){
 const ctx=await getSessionWithUser();if(!ctx)return null;
 const roles=await getUserRoles(ctx.session.userId,ctx.session.activeUnitId);
 const names=roles.map(x=>x.role);
 // حساب اصلی مدیر سامانه باید حتی در صورت قدیمی/متفاوت بودن شناسه نقش، دسترسی کامل مدیریت کاربران داشته باشد.
 const primaryAdmin=digits(ctx.user.phone)==="09123456789";
 const canWrite=primaryAdmin||names.some(x=>writeRoles.has(x));
 const allowed=primaryAdmin||names.some(x=>(write?writeRoles:readRoles).has(x));
 return allowed?{...ctx,canWrite}:null;
}
async function relationsFor(userId:string,isTest:boolean,db:ReturnType<typeof getDb>){
 const [own,res,allUnits]=await Promise.all([
  db.select().from(unitOwnerships).where(and(eq(unitOwnerships.userId,userId),eq(unitOwnerships.isTest,isTest))).all(),
  db.select().from(unitResidencies).where(and(eq(unitResidencies.userId,userId),eq(unitResidencies.isTest,isTest))).all(),
  db.select().from(units).all()
 ]);
 const map=new Map<string,{unitId:string;unitNumber:string;labels:string[];shareRatio?:number}>();
 for(const x of own.filter(x=>active(x.startDate,x.endDate))){const u=allUnits.find(y=>y.id===x.unitId);if(!u)continue;const r=map.get(u.id)||{unitId:u.id,unitNumber:u.unitNumber,labels:[]};r.labels.push("مالک");r.shareRatio=x.shareRatio;map.set(u.id,r);}
 for(const x of res.filter(x=>active(x.startDate,x.endDate))){const u=allUnits.find(y=>y.id===x.unitId);if(!u)continue;const r=map.get(u.id)||{unitId:u.id,unitNumber:u.unitNumber,labels:[]};r.labels.push("ساکن");map.set(u.id,r);}
 return Array.from(map.values()).sort((a,b)=>a.unitNumber.localeCompare(b.unitNumber,"fa",{numeric:true}));
}
export async function GET(){
 try{
  const ctx=await access(false);if(!ctx)return NextResponse.json({error:"دسترسی به مدیریت کاربران مجاز نیست"},{status:403});
  const db=getDb(),test=ctx.user.isTest;
  const [allUsers,allUnits,allRoles]=await Promise.all([
   db.select().from(users).where(eq(users.isTest,test)).orderBy(users.fullName).all(),
   db.select().from(units).all(),
   db.select().from(userRoles).where(eq(userRoles.isTest,test)).all()
  ]);
  const result=await Promise.all(allUsers.map(async u=>{
   const relations=await relationsFor(u.id,test,db);
   return {id:u.id,fullName:u.fullName,phone:u.phone,gender:u.gender,isActive:u.isActive,isTest:u.isTest,createdAt:u.createdAt,relations,units:relations.map(r=>({id:r.unitId,unitNumber:r.unitNumber})),roles:Array.from(new Set(allRoles.filter(r=>r.userId===u.id&&active(r.startDate,r.endDate)).map(r=>r.role)))};
  }));
  return NextResponse.json({users:result,units:allUnits.sort((a,b)=>a.unitNumber.localeCompare(b.unitNumber,"fa",{numeric:true})).map(({id,unitNumber})=>({id,unitNumber})),canManage:ctx.canWrite});
 }catch(e){console.error("Users GET",e);return NextResponse.json({error:"دریافت فهرست کاربران ناموفق بود"},{status:500});}
}
export async function POST(request:Request){
 try{
  const ctx=await access(true);if(!ctx?.canWrite)return NextResponse.json({error:"فقط رئیس هیئت‌مدیره یا دارنده مجوز users.manage می‌تواند کاربر ثبت کند"},{status:403});
  const b=await request.json() as {fullName?:string;phone?:string;gender?:string;unitIds?:string[];roles?:string[];password?:string;isActive?:boolean;sharePercent?:number};
  const fullName=b.fullName?.trim()||"",phone=digits(b.phone?.trim()||""),roles=Array.from(new Set((b.roles||[]).filter(x=>roleSet.has(x)))),unitIds=Array.from(new Set(b.unitIds||[]));
  if(fullName.length<3||!/^09\d{9}$/.test(phone))return NextResponse.json({error:"نام کامل و شماره موبایل معتبر وارد کنید"},{status:400});
  if(!roles.length)return NextResponse.json({error:"حداقل یک نقش انتخاب کنید"},{status:400});
  if((roles.includes("owner")||roles.includes("resident"))&&!unitIds.length)return NextResponse.json({error:"برای مالک یا ساکن حداقل یک واحد انتخاب کنید"},{status:400});
  if(unitIds.length&&!(roles.includes("owner")||roles.includes("resident")))return NextResponse.json({error:"برای اتصال واحد، نقش مالک یا ساکن را انتخاب کنید"},{status:400});
  if(!unitIds.length&&(!b.password||b.password.trim().length<3))return NextResponse.json({error:"برای کاربر بدون واحد، رمز عبور حداقل سه‌نویسه‌ای لازم است"},{status:400});
  const db=getDb(),test=ctx.user.isTest;
  const duplicate=await db.select({id:users.id}).from(users).where(eq(users.phone,phone)).get();
  if(duplicate)return NextResponse.json({error:"این شماره موبایل قبلاً ثبت شده است"},{status:409});
  const allUnits=await db.select().from(units).all(),chosen=unitIds.map(id=>allUnits.find(u=>u.id===id));
  if(chosen.some(x=>!x))return NextResponse.json({error:"یکی از واحدهای انتخاب‌شده معتبر نیست"},{status:400});
  const id=crypto.randomUUID(),date=today();
  await db.insert(users).values({id,fullName,phone,gender:b.gender==="male"||b.gender==="female"?b.gender:"unspecified",password:unitIds.length?null:b.password!.trim(),isActive:b.isActive!==false,createdBy:ctx.user.id,isTest:test}).run();
  for(const unitId of unitIds){
   if(roles.includes("owner")){await db.insert(unitOwnerships).values({id:crypto.randomUUID(),userId:id,unitId,shareRatio:Math.max(1,Math.min(100,Number(b.sharePercent)||100))/100,startDate:date,endDate:null,isTest:test}).run();await db.insert(userRoles).values({id:crypto.randomUUID(),userId:id,role:"owner",unitId,startDate:date,endDate:null,isTest:test}).run();}
   if(roles.includes("resident")){await db.insert(unitResidencies).values({id:crypto.randomUUID(),userId:id,unitId,startDate:date,endDate:null,isTest:test}).run();await db.insert(userRoles).values({id:crypto.randomUUID(),userId:id,role:"resident",unitId,startDate:date,endDate:null,isTest:test}).run();}
  }
  for(const role of roles.filter(x=>x!=="owner"&&x!=="resident"))await db.insert(userRoles).values({id:crypto.randomUUID(),userId:id,role,unitId:null,startDate:date,endDate:null,isTest:test}).run();
  return NextResponse.json({ok:true,id},{status:201});
 }catch(e){console.error("Users POST",e);return NextResponse.json({error:"ثبت کاربر انجام نشد"},{status:500});}
}
