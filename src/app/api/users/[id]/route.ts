import { NextResponse } from "next/server";
import { and,eq } from "drizzle-orm";
import { getSessionWithUser } from "@/lib/auth/session";
import { getUserRoles } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { users,units,userRoles,unitOwnerships,unitResidencies,payments,ownerPayments,chargeSettings } from "@/lib/db/schema";
const today=()=>new Date().toISOString().slice(0,10);
const todayJ=()=>{const p=new Intl.DateTimeFormat("en-US-u-ca-persian",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const g=(t:string)=>p.find(x=>x.type===t)?.value||"00";return g("year")+"-"+g("month")+"-"+g("day");};
const yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return d.toISOString().slice(0,10);};
const active=(s:string,e:string|null)=>s<=today()&&(!e||e>=today());
const digits=(v:string)=>v.replace(/[۰-۹٠-٩]/g,d=>{const f="۰۱۲۳۴۵۶۷۸۹",a="٠١٢٣٤٥٦٧٨٩",n=f.indexOf(d);return String(n>=0?n:a.indexOf(d));});
const allowedRoles=new Set(["owner","resident","chairman","board_member","financial_manager","executive_manager","caretaker"]);
const writers=new Set(["chairman","board_chairman","users.manage","مدیر سامانه","system_admin"]);
const readers=new Set(["chairman","board_chairman","users.manage","مدیر سامانه","system_admin","executive_manager","financial_manager"]);
const digits=(v:string)=>v.replace(/[۰-۹٠-٩]/g,d=>{const f="۰۱۲۳۴۵۶۷۸۹",a="٠١٢٣٤٥٦٧٨٩",n=f.indexOf(d);return String(n>=0?n:a.indexOf(d));});
async function auth(write=false){const c=await getSessionWithUser();if(!c)return null;const rs=await getUserRoles(c.session.userId,c.session.activeUnitId);const names=rs.map(x=>x.role);const primaryAdmin=digits(c.user.phone)==="09123456789";const canWrite=primaryAdmin||names.some(x=>writers.has(x));return primaryAdmin||names.some(x=>(write?writers:readers).has(x))?{...c,canWrite}:null;}
async function relationData(id:string,test:boolean,db:ReturnType<typeof getDb>){
 const [o,r,us,rs]=await Promise.all([db.select().from(unitOwnerships).where(and(eq(unitOwnerships.userId,id),eq(unitOwnerships.isTest,test))).all(),db.select().from(unitResidencies).where(and(eq(unitResidencies.userId,id),eq(unitResidencies.isTest,test))).all(),db.select().from(units).all(),db.select().from(userRoles).where(and(eq(userRoles.userId,id),eq(userRoles.isTest,test))).all()]);
 const map=new Map<string,{unitId:string;unitNumber:string;labels:string[];shareRatio?:number}>();
 for(const x of o.filter(x=>active(x.startDate,x.endDate))){const u=us.find(y=>y.id===x.unitId);if(!u)continue;const z=map.get(u.id)||{unitId:u.id,unitNumber:u.unitNumber,labels:[]};z.labels.push("مالک");z.shareRatio=x.shareRatio;map.set(u.id,z);}
 for(const x of r.filter(x=>active(x.startDate,x.endDate))){const u=us.find(y=>y.id===x.unitId);if(!u)continue;const z=map.get(u.id)||{unitId:u.id,unitNumber:u.unitNumber,labels:[]};z.labels.push("ساکن");map.set(u.id,z);}
 return {relations:Array.from(map.values()),roles:Array.from(new Set(rs.filter(x=>active(x.startDate,x.endDate)).map(x=>x.role)))};
}
export async function GET(_req:Request,ctx:{params:Promise<{id:string}>}){
 try{const a=await auth(false);if(!a)return NextResponse.json({error:"دسترسی مجاز نیست"},{status:403});const {id}=await ctx.params,db=getDb();const u=await db.select().from(users).where(and(eq(users.id,id),eq(users.isTest,a.user.isTest))).get();if(!u)return NextResponse.json({error:"کاربر پیدا نشد"},{status:404});
 const [{relations,roles},p,op,settings]=await Promise.all([relationData(id,u.isTest,db),db.select().from(payments).where(and(eq(payments.userId,id),eq(payments.isTest,u.isTest))).all(),db.select().from(ownerPayments).where(and(eq(ownerPayments.userId,id),eq(ownerPayments.isTest,u.isTest))).all(),db.select().from(chargeSettings).where(eq(chargeSettings.isTest,u.isTest)).all()]);
 const all=[...p,...op],resUnits=relations.filter(x=>x.labels.includes("ساکن")).map(x=>x.unitId),start=settings.map(x=>x.effectiveFrom.slice(0,7)).sort()[0],end=todayJ().slice(0,7);let debtMonths=0;
 if(start&&start<=end){const periods:string[]=[];let y=Number(start.slice(0,4)),m=Number(start.slice(5,7)),ey=Number(end.slice(0,4)),em=Number(end.slice(5,7));while(y<ey||(y===ey&&m<=em)){periods.push(y+"-"+String(m).padStart(2,"0"));if(++m===13){m=1;y++;}if(periods.length>240)break;}for(const unitId of resUnits){const covered=new Set(p.filter(x=>x.unitId===unitId&&(x.status==="approved"||x.status==="pending")).map(x=>x.forMonth));debtMonths+=periods.filter(x=>!covered.has(x)).length;}}
 return NextResponse.json({user:{id:u.id,fullName:u.fullName,phone:u.phone,gender:u.gender,isActive:u.isActive,isTest:u.isTest,createdAt:u.createdAt,relations,units:relations.map(x=>({id:x.unitId,unitNumber:x.unitNumber})),roles,financial:{approved:all.filter(x=>x.status==="approved").length,pending:all.filter(x=>x.status==="pending").length,rejected:all.filter(x=>x.status==="rejected").length,debtMonths}}});
 }catch(e){console.error("User detail GET",e);return NextResponse.json({error:"دریافت اطلاعات کاربر ناموفق بود"},{status:500});}
}
export async function PUT(req:Request,ctx:{params:Promise<{id:string}>}){
 try{const a=await auth(true);if(!a?.canWrite)return NextResponse.json({error:"فقط رئیس هیئت‌مدیره یا دارنده مجوز users.manage اجازه ویرایش دارد"},{status:403});const {id}=await ctx.params,db=getDb();const target=await db.select().from(users).where(and(eq(users.id,id),eq(users.isTest,a.user.isTest))).get();if(!target)return NextResponse.json({error:"کاربر پیدا نشد"},{status:404});
 const b=await req.json() as {fullName?:string;phone?:string;gender?:string;unitIds?:string[];roles?:string[];password?:string;isActive?:boolean;sharePercent?:number};
 const fullName=b.fullName?.trim()||"",phone=digits(b.phone?.trim()||""),roles=Array.from(new Set((b.roles||[]).filter(x=>allowedRoles.has(x)))),unitIds=Array.from(new Set(b.unitIds||[]));
 if(fullName.length<3||!/^09\d{9}$/.test(phone))return NextResponse.json({error:"نام و شماره موبایل معتبر وارد کنید"},{status:400});
 if(!roles.length)return NextResponse.json({error:"حداقل یک نقش انتخاب کنید"},{status:400});
 if((roles.includes("owner")||roles.includes("resident"))&&!unitIds.length)return NextResponse.json({error:"برای مالک یا ساکن حداقل یک واحد لازم است"},{status:400});
 if(unitIds.length&&!(roles.includes("owner")||roles.includes("resident")))return NextResponse.json({error:"برای اتصال واحد، نقش مالک یا ساکن را انتخاب کنید"},{status:400});
 const duplicate=await db.select({id:users.id}).from(users).where(eq(users.phone,phone)).get();if(duplicate&&duplicate.id!==id)return NextResponse.json({error:"این شماره موبایل قبلاً ثبت شده است"},{status:409});
 const allUnits=await db.select().from(units).all();if(unitIds.some(x=>!allUnits.some(u=>u.id===x)))return NextResponse.json({error:"واحد انتخاب‌شده معتبر نیست"},{status:400});
 if(!unitIds.length&&!b.password?.trim()&&!target.password)return NextResponse.json({error:"برای حساب بدون واحد، رمز عبور لازم است"},{status:400});
 if(id===a.user.id&&b.isActive===false)return NextResponse.json({error:"امکان غیرفعال‌کردن حساب خودتان وجود ندارد"},{status:400});
 await db.update(users).set({fullName,phone,gender:b.gender==="male"||b.gender==="female"?b.gender:"unspecified",password:unitIds.length?null:(b.password?.trim()||target.password),isActive:b.isActive!==false}).where(eq(users.id,id)).run();
 const endDate=yesterday(),date=today(),test=target.isTest;
 await Promise.all([db.update(unitOwnerships).set({endDate}).where(and(eq(unitOwnerships.userId,id),eq(unitOwnerships.isTest,test))).run(),db.update(unitResidencies).set({endDate}).where(and(eq(unitResidencies.userId,id),eq(unitResidencies.isTest,test))).run(),db.update(userRoles).set({endDate}).where(and(eq(userRoles.userId,id),eq(userRoles.isTest,test))).run()]);
 for(const unitId of unitIds){
  if(roles.includes("owner")){await db.insert(unitOwnerships).values({id:crypto.randomUUID(),userId:id,unitId,shareRatio:Math.max(1,Math.min(100,Number(b.sharePercent)||100))/100,startDate:date,endDate:null,isTest:test}).run();await db.insert(userRoles).values({id:crypto.randomUUID(),userId:id,role:"owner",unitId,startDate:date,endDate:null,isTest:test}).run();}
  if(roles.includes("resident")){await db.insert(unitResidencies).values({id:crypto.randomUUID(),userId:id,unitId,startDate:date,endDate:null,isTest:test}).run();await db.insert(userRoles).values({id:crypto.randomUUID(),userId:id,role:"resident",unitId,startDate:date,endDate:null,isTest:test}).run();}
 }
 for(const role of roles.filter(x=>x!=="owner"&&x!=="resident"))await db.insert(userRoles).values({id:crypto.randomUUID(),userId:id,role,unitId:null,startDate:date,endDate:null,isTest:test}).run();
 return NextResponse.json({ok:true});
 }catch(e){console.error("User PUT",e);return NextResponse.json({error:"ذخیره تغییرات کاربر ناموفق بود"},{status:500});}
}
export async function PATCH(req:Request,ctx:{params:Promise<{id:string}>}){
 try{const a=await auth(true);if(!a?.canWrite)return NextResponse.json({error:"دسترسی ویرایش مجاز نیست"},{status:403});const {id}=await ctx.params,db=getDb();const target=await db.select().from(users).where(and(eq(users.id,id),eq(users.isTest,a.user.isTest))).get();if(!target)return NextResponse.json({error:"کاربر پیدا نشد"},{status:404});const b=await req.json() as {isActive?:boolean};if(typeof b.isActive!=="boolean")return NextResponse.json({error:"وضعیت معتبر نیست"},{status:400});if(id===a.user.id&&!b.isActive)return NextResponse.json({error:"امکان غیرفعال‌کردن حساب خودتان وجود ندارد"},{status:400});await db.update(users).set({isActive:b.isActive}).where(eq(users.id,id)).run();return NextResponse.json({ok:true});}
 catch(e){console.error("User PATCH",e);return NextResponse.json({error:"تغییر وضعیت ناموفق بود"},{status:500});}
}
export async function DELETE(_req:Request,ctx:{params:Promise<{id:string}>}){
 try{const a=await auth(true);if(!a?.canWrite)return NextResponse.json({error:"دسترسی حذف مجاز نیست"},{status:403});const {id}=await ctx.params,db=getDb();const target=await db.select().from(users).where(and(eq(users.id,id),eq(users.isTest,a.user.isTest))).get();if(!target)return NextResponse.json({error:"کاربر پیدا نشد"},{status:404});if(id===a.user.id)return NextResponse.json({error:"امکان حذف حساب خودتان وجود ندارد"},{status:400});await db.update(users).set({isActive:false}).where(eq(users.id,id)).run();return NextResponse.json({ok:true,softDeleted:true});}
 catch(e){console.error("User DELETE",e);return NextResponse.json({error:"حذف نرم کاربر ناموفق بود"},{status:500});}
}
