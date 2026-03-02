// AnnouncKit Database Schema — Drizzle ORM
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  pgEnum,
} from "drizzle-orm/pg-core";

// ─── Enums ───────────────────────────────────────────────────────────────────
export const tierEnum = pgEnum("tier", ["free", "starter", "pro"]);
export const announcementTypeEnum = pgEnum("announcement_type", [
  "bar_top",
  "bar_bottom",
  "toast",
  "modal",
]);
export const announcementStatusEnum = pgEnum("announcement_status", [
  "draft",
  "active",
  "paused",
  "archived",
]);

// ─── Users ───────────────────────────────────────────────────────────────────
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name"),
  emailVerified: timestamp("email_verified"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Workspaces ──────────────────────────────────────────────────────────────
export const workspaces = pgTable("workspaces", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  // Public-facing key embedded in the widget script tag
  widgetKey: text("widget_key").notNull().unique(),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tier: tierEnum("tier").default("free").notNull(),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  // Rolling monthly impression counter (reset on billing cycle)
  impressionsThisMonth: integer("impressions_this_month").default(0).notNull(),
  impressionsResetAt: timestamp("impressions_reset_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Announcements ───────────────────────────────────────────────────────────
export const announcements = pgTable("announcements", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  ctaLabel: text("cta_label"),
  ctaUrl: text("cta_url"),
  type: announcementTypeEnum("type").default("bar_top").notNull(),
  status: announcementStatusEnum("status").default("draft").notNull(),
  backgroundColor: text("background_color").default("#f59e0b").notNull(),
  textColor: text("text_color").default("#000000").notNull(),
  dismissible: boolean("dismissible").default(true).notNull(),
  // Optional URL glob pattern — only show on matching pages
  targetUrlPattern: text("target_url_pattern"),
  impressionCount: integer("impression_count").default(0).notNull(),
  clickCount: integer("click_count").default(0).notNull(),
  startsAt: timestamp("starts_at"),
  endsAt: timestamp("ends_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Impression log (deduplication by visitor+announcement per day) ───────────
export const impressionLogs = pgTable("impression_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  announcementId: uuid("announcement_id")
    .notNull()
    .references(() => announcements.id, { onDelete: "cascade" }),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  // SHA-256 hash of (ip + userAgent + date) for privacy-preserving deduplication
  visitorHash: text("visitor_hash").notNull(),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
});

// ─── Click log ───────────────────────────────────────────────────────────────
export const clickLogs = pgTable("click_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  announcementId: uuid("announcement_id")
    .notNull()
    .references(() => announcements.id, { onDelete: "cascade" }),
  visitorHash: text("visitor_hash").notNull(),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
});

// ─── Digest subscriptions ─────────────────────────────────────────────────────
export const digestSettings = pgTable("digest_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" })
    .unique(),
  enabled: boolean("enabled").default(true).notNull(),
  // 'weekly' | 'monthly'
  frequency: text("frequency").default("weekly").notNull(),
  recipientEmail: text("recipient_email").notNull(),
  lastSentAt: timestamp("last_sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Type exports ─────────────────────────────────────────────────────────────
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Workspace = typeof workspaces.$inferSelect;
export type NewWorkspace = typeof workspaces.$inferInsert;
export type Announcement = typeof announcements.$inferSelect;
export type NewAnnouncement = typeof announcements.$inferInsert;
