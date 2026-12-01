import {
  pgTable, uuid, text, varchar, timestamp, integer, boolean,
  numeric, jsonb, index, uniqueIndex, pgEnum, type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const roleEnum = pgEnum("role", ["owner", "admin", "employee", "publisher", "affiliate", "user"]);
export const accountStatusEnum = pgEnum("account_status", ["active", "suspended", "archived"]);
export const offerStatusEnum = pgEnum("offer_status", ["draft", "pending", "approved", "active", "paused", "disabled"]);
export const conversionStatusEnum = pgEnum("conversion_status", ["pending", "approved", "rejected", "reversed"]);
export const withdrawalStatusEnum = pgEnum("withdrawal_status", ["pending", "approved", "processing", "paid", "rejected"]);
export const ticketStatusEnum = pgEnum("ticket_status", ["open", "pending", "resolved", "closed"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: varchar("full_name", { length: 120 }).notNull(),
  username: varchar("username", { length: 60 }).notNull(),
  email: varchar("email", { length: 190 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  status: accountStatusEnum("status").notNull().default("active"),
  parentId: uuid("parent_id").references((): AnyPgColumn => users.id, {
    onDelete: "set null",
  }),
  createdById: uuid("created_by_id").references((): AnyPgColumn => users.id, {
    onDelete: "set null",
  }),
  whatsapp: varchar("whatsapp", { length: 30 }),
  company: varchar("company", { length: 120 }),
  notes: text("notes"),
  sessionVersion: integer("session_version").notNull().default(0),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  emailUq: uniqueIndex("users_email_uq").on(t.email),
  userUq: uniqueIndex("users_username_uq").on(t.username),
  parentIdx: index("users_parent_idx").on(t.parentId),
  roleIdx: index("users_role_idx").on(t.role),
  singleOwner: uniqueIndex("users_single_owner").on(sql`(role)`).where(sql`role = 'owner'`),
}));

export const offers = pgTable("offers", {
  id: uuid("id").primaryKey().defaultRandom(),
  offerNumber: integer("offer_number").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  advertiser: varchar("advertiser", { length: 120 }),
  network: varchar("network", { length: 120 }),
  originalUrl: text("original_url").notNull(),
  trackingUrl: text("tracking_url").notNull(),
  postbackUrl: text("postback_url"),
  originalPayout: numeric("original_payout", { precision: 14, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull().default("INR"),
  countries: jsonb("countries").$type<string[]>().notNull().default([]),
  category: varchar("category", { length: 80 }),
  description: text("description"),
  allowedTraffic: jsonb("allowed_traffic").$type<string[]>().notNull().default([]),
  restrictions: text("restrictions"),
  status: offerStatusEnum("status").notNull().default("draft"),
  approvalStatus: varchar("approval_status", { length: 20 }).notNull().default("pending"),
  createdById: uuid("created_by_id").notNull().references(() => users.id),
  ownerScopeId: uuid("owner_scope_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  numberUq: uniqueIndex("offers_number_uq").on(t.offerNumber),
  scopeIdx: index("offers_scope_idx").on(t.ownerScopeId),
}));

export const offerAssignments = pgTable("offer_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  offerId: uuid("offer_id").notNull().references(() => offers.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  assignedById: uuid("assigned_by_id").notNull().references(() => users.id),
  payout: numeric("payout", { precision: 14, scale: 2 }).notNull(),
  maxDownstreamPayout: numeric("max_downstream_payout", { precision: 14, scale: 2 }).notNull(),
  cutbackClickPct: numeric("cutback_click_pct", { precision: 5, scale: 2 }).notNull().default("0"),
  cutbackConvPct: numeric("cutback_conv_pct", { precision: 5, scale: 2 }).notNull().default("0"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  uq: uniqueIndex("assign_offer_user_uq").on(t.offerId, t.userId),
}));

export const clicks = pgTable("clicks", {
  id: uuid("id").primaryKey().defaultRandom(),
  offerId: uuid("offer_id").notNull().references(() => offers.id),
  userId: uuid("user_id").notNull().references(() => users.id),
  clickToken: varchar("click_token", { length: 32 }).notNull(),
  ipHash: varchar("ip_hash", { length: 64 }),
  userAgent: text("user_agent"),
  source: varchar("source", { length: 80 }),
  campaign: varchar("campaign", { length: 80 }),
  subId: varchar("sub_id", { length: 120 }),
  isDuplicate: boolean("is_duplicate").notNull().default(false),
  isInvalid: boolean("is_invalid").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  clickTokenUq: uniqueIndex("click_token_uq").on(t.clickToken),
  offerIdx: index("clicks_offer_idx").on(t.offerId),
  userIdx: index("clicks_user_idx").on(t.userId),
}));

export const conversions = pgTable("conversions", {
  id: uuid("id").primaryKey().defaultRandom(),
  clickId: uuid("click_id").references(() => clicks.id),
  offerId: uuid("offer_id").notNull().references(() => offers.id),
  userId: uuid("user_id").notNull().references(() => users.id),
  txId: varchar("tx_id", { length: 120 }).notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  payoutAtTime: numeric("payout_at_time", { precision: 14, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull(),
  status: conversionStatusEnum("status").notNull().default("pending"),
  rawPayload: jsonb("raw_payload"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
}, (t) => ({
  txUq: uniqueIndex("conv_tx_uq").on(t.offerId, t.txId),
  userIdx: index("conv_user_idx").on(t.userId),
}));

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id),
  conversionId: uuid("conversion_id").references(() => conversions.id),
  withdrawalId: uuid("withdrawal_id"),
  type: varchar("type", { length: 40 }).notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull(),
  reference: varchar("reference", { length: 120 }),
  note: text("note"),
  createdById: uuid("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const withdrawals = pgTable("withdrawals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull(),
  method: varchar("method", { length: 40 }).notNull(),
  details: jsonb("details").$type<Record<string, string>>().notNull(),
  status: withdrawalStatusEnum("status").notNull().default("pending"),
  reviewedById: uuid("reviewed_by_id").references(() => users.id),
  txRef: varchar("tx_ref", { length: 120 }),
  internalNotes: text("internal_notes"),
  requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
}, (t) => ({
  userIdx: index("wd_user_idx").on(t.userId),
}));

export const shortLinks = pgTable("short_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 16 }).notNull(),
  domain: varchar("domain", { length: 120 }).notNull(),
  userId: uuid("user_id").notNull().references(() => users.id),
  offerId: uuid("offer_id").references(() => offers.id),
  destination: text("destination").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  codeUq: uniqueIndex("short_code_uq").on(t.domain, t.code),
}));

export const supportTickets = pgTable("support_tickets", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id),
  subject: varchar("subject", { length: 160 }).notNull(),
  category: varchar("category", { length: 60 }).notNull(),
  priority: varchar("priority", { length: 20 }).notNull().default("normal"),
  status: ticketStatusEnum("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const supportMessages = pgTable("support_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  ticketId: uuid("ticket_id").notNull().references(() => supportTickets.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").notNull().references(() => users.id),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 40 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body"),
  link: text("link"),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id").references(() => users.id),
  action: varchar("action", { length: 80 }).notNull(),
  targetType: varchar("target_type", { length: 40 }),
  targetId: varchar("target_id", { length: 120 }),
  context: jsonb("context"),
  status: varchar("status", { length: 20 }).notNull().default("success"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  actorIdx: index("audit_actor_idx").on(t.actorId),
  actionIdx: index("audit_action_idx").on(t.action),
}));