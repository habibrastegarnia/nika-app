import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ===== ۱. کاربران =====
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull().unique(),
  gender: text("gender").notNull().default("unspecified"),
  passwordHash: text("password_hash").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  createdBy: text("created_by"),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۲. واحدها =====
export const units = sqliteTable("units", {
  id: text("id").primaryKey(),
  unitNumber: text("unit_number").notNull().unique(),
  floor: integer("floor").notNull(),
  parkingNumber: text("parking_number"),
  storageNumber: text("storage_number"),
});

// ===== ۳. مالکیت (چند-به-چند) =====
export const unitOwnerships = sqliteTable("unit_ownerships", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  unitId: text("unit_id").notNull().references(() => units.id),
  shareRatio: real("share_ratio").notNull().default(1.0),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۴. سکونت =====
export const unitResidencies = sqliteTable("unit_residencies", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  unitId: text("unit_id").notNull().references(() => units.id),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۵. نقش‌ها =====
export const userRoles = sqliteTable("user_roles", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  role: text("role").notNull(),
  unitId: text("unit_id").references(() => units.id),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۶. نشست‌ها =====
export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  expiresAt: text("expires_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۷. تنظیمات شارژ =====
export const chargeSettings = sqliteTable("charge_settings", {
  id: text("id").primaryKey(),
  monthlyCharge: integer("monthly_charge").notNull(),
  ownerChargeYearly: integer("owner_charge_yearly").notNull(),
  lateFeePercent: real("late_fee_percent").notNull().default(0),
  lateFeeEnabled: integer("late_fee_enabled", { mode: "boolean" }).notNull().default(false),
  effectiveFrom: text("effective_from").notNull(),
  approvedBy: text("approved_by").references(() => users.id),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۸. اقساط شارژ مالکانه =====
export const ownerChargeInstallments = sqliteTable("owner_charge_installments", {
  id: text("id").primaryKey(),
  unitId: text("unit_id").notNull().references(() => units.id),
  year: integer("year").notNull(),
  installmentNumber: integer("installment_number").notNull(),
  amount: integer("amount").notNull(),
  dueDate: text("due_date").notNull(),
  status: text("status").notNull().default("pending"),
});

// ===== ۹. واریزی‌های شارژ ماهیانه =====
export const payments = sqliteTable("payments", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  unitId: text("unit_id").notNull().references(() => units.id),
  amount: integer("amount").notNull(),
  paymentDate: text("payment_date").notNull(),
  trackingCode: text("tracking_code"),
  receiptImageUrl: text("receipt_image_url"),
  forMonth: text("for_month").notNull(),
  status: text("status").notNull().default("pending"),
  reviewedBy: text("reviewed_by").references(() => users.id),
  reviewedAt: text("reviewed_at"),
  rejectionReason: text("rejection_reason"),
  fund: text("fund").notNull().default("current"),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۱۰. واریزی‌های شارژ مالکانه =====
export const ownerPayments = sqliteTable("owner_payments", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  unitId: text("unit_id").notNull().references(() => units.id),
  installmentId: text("installment_id").references(() => ownerChargeInstallments.id),
  amount: integer("amount").notNull(),
  paymentDate: text("payment_date").notNull(),
  trackingCode: text("tracking_code"),
  receiptImageUrl: text("receipt_image_url"),
  status: text("status").notNull().default("pending"),
  reviewedBy: text("reviewed_by").references(() => users.id),
  reviewedAt: text("reviewed_at"),
  rejectionReason: text("rejection_reason"),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۱۱. هزینه‌ها =====
export const expenses = sqliteTable("expenses", {
  id: text("id").primaryKey(),
  createdBy: text("created_by").notNull().references(() => users.id),
  fund: text("fund").notNull(),
  category: text("category").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  amount: integer("amount").notNull(),
  attachmentUrl: text("attachment_url"),
  status: text("status").notNull().default("draft"),
  financeApprovedBy: text("finance_approved_by").references(() => users.id),
  financeApprovedAt: text("finance_approved_at"),
  chairApprovedBy: text("chair_approved_by").references(() => users.id),
  chairApprovedAt: text("chair_approved_at"),
  rejectionReason: text("rejection_reason"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۱۲. تابلوی عمومی =====
export const posts = sqliteTable("posts", {
  id: text("id").primaryKey(),
  authorId: text("author_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
  deletedBy: text("deleted_by").references(() => users.id),
  deletionReason: text("deletion_reason"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۱۳. کامنت‌ها =====
export const comments = sqliteTable("comments", {
  id: text("id").primaryKey(),
  postId: text("post_id").notNull().references(() => posts.id),
  authorId: text("author_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۱۴. پیام‌های مستقیم =====
export const messages = sqliteTable("messages", {
  id: text("id").primaryKey(),
  senderId: text("sender_id").notNull().references(() => users.id),
  recipientId: text("recipient_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  parentMessageId: text("parent_message_id"),
  isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});

// ===== ۱۵. اعلان‌ها =====
export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  type: text("type").notNull(),
  title: text("title").notNull(),
  body: text("body"),
  link: text("link"),
  isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
});


// ===== ۱۶. رویدادهای حسابرسی =====
// بدون FK برای actor/entity تا حذف حساب، سابقهٔ ممیزی را از بین نبرد.
export const auditEvents = sqliteTable("audit_events", {
  id: text("id").primaryKey(),
  actorId: text("actor_id"),
  actorIsTest: integer("actor_is_test", { mode: "boolean" }).notNull().default(false),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  metadata: text("metadata"),
  isTest: integer("is_test", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
