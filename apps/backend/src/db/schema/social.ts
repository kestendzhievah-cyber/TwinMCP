import { pgTable, text, timestamp, integer, date, index, uniqueIndex } from "drizzle-orm/pg-core";
import { users } from "./core";

// ─── Admin-only social tracking (Instagram, TikTok) ─────────────────────────
// The founder's organic accounts (and competitors or inspirations), their
// follower curve and their posts' stats. Filled by the Metricool sync
// (lib/social/sync.ts) or by hand. Gated to admins (isAdminEmail) at every API
// route and page, never exposed to normal users.

export const socialPlatforms = ["instagram", "tiktok"] as const;
export type SocialPlatform = (typeof socialPlatforms)[number];

export const socialAccountKinds = ["own", "competitor", "inspiration"] as const;
export type SocialAccountKind = (typeof socialAccountKinds)[number];

/** Where an account's numbers come from. */
export const socialSources = ["metricool", "manual"] as const;
export type SocialSource = (typeof socialSources)[number];

export const socialPostFormats = ["post", "carousel", "reel", "video", "story", "other"] as const;
export type SocialPostFormat = (typeof socialPostFormats)[number];

export const socialAccounts = pgTable(
  "social_accounts",
  {
    id: text("id").primaryKey(),
    platform: text("platform").$type<SocialPlatform>().notNull(),
    /** Lowercase, without the leading "@" (lib/social/metrics normalizeHandle). */
    handle: text("handle").notNull(),
    label: text("label").notNull().default(""),
    kind: text("kind").$type<SocialAccountKind>().notNull().default("own"),
    source: text("source").$type<SocialSource>().notNull().default("manual"),
    /** Metricool brand id (`blogId`) when source = metricool. */
    metricoolBlogId: integer("metricool_blog_id"),
    notes: text("notes").notNull().default(""),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    /** Last sync failure, short and free of secrets; null after a clean sync. */
    lastSyncError: text("last_sync_error"),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("social_accounts_platform_handle_unique").on(t.platform, t.handle)]
);

// One row per account and day (Europe/Paris calendar day): the follower count
// that day. A level, never a sum: deltas are differences between two days.
export const socialSnapshots = pgTable(
  "social_snapshots",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => socialAccounts.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    followers: integer("followers"),
    /** Posts on the profile that day, when known (manual entries). */
    postsTotal: integer("posts_total"),
    source: text("source").$type<SocialSource>().notNull().default("manual"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("social_snapshots_account_day_unique").on(t.accountId, t.day)]
);

// One row per published post, reel or video, with its latest stats. A sync
// overwrites the stats of the posts it sees again (they keep growing).
export const socialPosts = pgTable(
  "social_posts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => socialAccounts.id, { onDelete: "cascade" }),
    /** Metricool post / reel / video id, or "manual:<uuid>". */
    externalId: text("external_id").notNull(),
    url: text("url"),
    caption: text("caption").notNull().default(""),
    format: text("format").$type<SocialPostFormat>().notNull().default("other"),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
    views: integer("views"),
    reach: integer("reach"),
    likes: integer("likes"),
    comments: integer("comments"),
    shares: integer("shares"),
    saves: integer("saves"),
    source: text("source").$type<SocialSource>().notNull().default("manual"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("social_posts_account_external_unique").on(t.accountId, t.externalId),
    index("social_posts_account_published_idx").on(t.accountId, t.publishedAt),
  ]
);

export type SocialAccount = typeof socialAccounts.$inferSelect;
export type SocialSnapshot = typeof socialSnapshots.$inferSelect;
export type SocialPost = typeof socialPosts.$inferSelect;
