import {
  pgTable,
  uuid,
  text,
  varchar,
  boolean,
  integer,
  timestamp,
  pgEnum,
  jsonb,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// Enums
export const planEnum = pgEnum('plan', ['free', 'starter', 'pro']);
export const announcementTypeEnum = pgEnum('announcement_type', [
  'top_bar',
  'bottom_bar',
  'toast',
  'modal',
]);
export const eventTypeEnum = pgEnum('event_type', [
  'impression',
  'click',
  'dismiss',
]);
export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'active',
  'canceled',
  'past_due',
]);

// Users
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name'),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Workspaces
export const workspaces = pgTable('workspaces', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  workspaceKey: varchar('workspace_key', { length: 72 }).notNull().unique(),
  plan: planEnum('plan').notNull().default('free'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Announcements
export const announcements = pgTable('announcements', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  ctaText: text('cta_text'),
  ctaUrl: text('cta_url'),
  type: announcementTypeEnum('type').notNull().default('top_bar'),
  bgColor: varchar('bg_color', { length: 7 }).notNull().default('#000000'),
  textColor: varchar('text_color', { length: 7 }).notNull().default('#ffffff'),
  targetRules: jsonb('target_rules').notNull().default({}),
  startAt: timestamp('start_at'),
  endAt: timestamp('end_at'),
  isActive: boolean('is_active').notNull().default(true),
  impressionCount: integer('impression_count').notNull().default(0),
  clickCount: integer('click_count').notNull().default(0),
  dismissCount: integer('dismiss_count').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// Announcement Events
export const announcementEvents = pgTable('announcement_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  announcementId: uuid('announcement_id')
    .notNull()
    .references(() => announcements.id, { onDelete: 'cascade' }),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  eventType: eventTypeEnum('event_type').notNull(),
  sessionId: varchar('session_id', { length: 64 }).notNull(),
  pageUrl: text('page_url').notNull().default(''),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Subscriptions
export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  plan: planEnum('plan').notNull().default('free'),
  stripeCustomerId: text('stripe_customer_id'),
  stripeSubscriptionId: text('stripe_subscription_id'),
  status: subscriptionStatusEnum('status').notNull().default('active'),
  currentPeriodEnd: timestamp('current_period_end'),
  monthlyImpressions: integer('monthly_impressions').notNull().default(0),
  impressionResetAt: timestamp('impression_reset_at').notNull().defaultNow(),
});

// Types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Workspace = typeof workspaces.$inferSelect;
export type NewWorkspace = typeof workspaces.$inferInsert;
export type Announcement = typeof announcements.$inferSelect;
export type NewAnnouncement = typeof announcements.$inferInsert;
export type AnnouncementEvent = typeof announcementEvents.$inferSelect;
export type NewAnnouncementEvent = typeof announcementEvents.$inferInsert;
export type Subscription = typeof subscriptions.$inferSelect;
export type NewSubscription = typeof subscriptions.$inferInsert;
