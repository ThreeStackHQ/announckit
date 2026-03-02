-- AnnouncKit — Initial Database Migration

CREATE TYPE "plan" AS ENUM ('free', 'starter', 'pro');
CREATE TYPE "announcement_type" AS ENUM ('top_bar', 'bottom_bar', 'toast', 'modal');
CREATE TYPE "event_type" AS ENUM ('impression', 'click', 'dismiss');
CREATE TYPE "subscription_status" AS ENUM ('active', 'canceled', 'past_due');

CREATE TABLE "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" text NOT NULL UNIQUE,
  "name" text,
  "password_hash" text NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE "workspaces" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "workspace_key" varchar(72) NOT NULL UNIQUE,
  "plan" "plan" NOT NULL DEFAULT 'free',
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE "announcements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "workspace_id" uuid NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "body" text NOT NULL,
  "cta_text" text,
  "cta_url" text,
  "type" "announcement_type" NOT NULL DEFAULT 'top_bar',
  "bg_color" varchar(7) NOT NULL DEFAULT '#000000',
  "text_color" varchar(7) NOT NULL DEFAULT '#ffffff',
  "target_rules" jsonb NOT NULL DEFAULT '{}',
  "start_at" timestamp,
  "end_at" timestamp,
  "is_active" boolean NOT NULL DEFAULT true,
  "impression_count" integer NOT NULL DEFAULT 0,
  "click_count" integer NOT NULL DEFAULT 0,
  "dismiss_count" integer NOT NULL DEFAULT 0,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE "announcement_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "announcement_id" uuid NOT NULL REFERENCES "announcements"("id") ON DELETE CASCADE,
  "workspace_id" uuid NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
  "event_type" "event_type" NOT NULL,
  "session_id" varchar(64) NOT NULL,
  "page_url" text NOT NULL DEFAULT '',
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE "subscriptions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "plan" "plan" NOT NULL DEFAULT 'free',
  "stripe_customer_id" text,
  "stripe_subscription_id" text,
  "status" "subscription_status" NOT NULL DEFAULT 'active',
  "current_period_end" timestamp,
  "monthly_impressions" integer NOT NULL DEFAULT 0,
  "impression_reset_at" timestamp NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_workspaces_user_id ON workspaces(user_id);
CREATE INDEX idx_workspaces_workspace_key ON workspaces(workspace_key);
CREATE INDEX idx_announcements_workspace_id ON announcements(workspace_id);
CREATE INDEX idx_announcements_is_active ON announcements(is_active);
CREATE INDEX idx_announcement_events_announcement_id ON announcement_events(announcement_id);
CREATE INDEX idx_announcement_events_workspace_id ON announcement_events(workspace_id);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
