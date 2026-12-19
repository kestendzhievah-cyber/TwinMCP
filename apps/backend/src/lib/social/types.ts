// Shapes of the admin social API, shared by the routes and the client panels.
// Types only: safe to import from "use client" files.

import type {
  SocialAccountKind,
  SocialPlatform,
  SocialPostFormat,
  SocialSource,
} from "@/db/schema/social";
import type { ContentTotals, FollowerPoint, FormatRow, SignupCounts, WeekContent } from "./metrics";

export type {
  SocialAccountKind,
  SocialPlatform,
  SocialPostFormat,
  SocialSource,
  ContentTotals,
  FollowerPoint,
  FormatRow,
  SignupCounts,
  WeekContent,
};

export interface AccountSummary {
  id: string;
  platform: SocialPlatform;
  handle: string;
  label: string;
  kind: SocialAccountKind;
  source: SocialSource;
  metricoolBlogId: number | null;
  notes: string;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
  profileUrl: string;
  bioLink: string;
  followers: number | null;
  followersDay: string | null;
  followersDelta7: number | null;
  followersDelta30: number | null;
  /** Content published in the last 7 days, and in the 7 days before. */
  last7: ContentTotals;
  prev7: ContentTotals;
  last30: ContentTotals;
  /** Sign-ups whose link carried utm_content = this handle. */
  signups: SignupCounts;
  /** Follower counts of the last 90 days, for the row's small curve. */
  spark: FollowerPoint[];
}

export interface PostRow {
  id: string;
  url: string | null;
  caption: string;
  format: SocialPostFormat;
  publishedAt: string;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  interactions: number;
  engagementRate: number | null;
  source: SocialSource;
}

export interface SnapshotRow {
  day: string;
  followers: number | null;
  postsTotal: number | null;
  source: SocialSource;
}

export interface OverviewPayload {
  metricool: { configured: boolean };
  accounts: AccountSummary[];
  signups: {
    byPlatform: Record<SocialPlatform, SignupCounts>;
    weekly: { week: string; instagram: number; tiktok: number }[];
  };
}

export interface DetailPayload {
  metricool: { configured: boolean };
  account: AccountSummary;
  followers: FollowerPoint[];
  weekly: WeekContent[];
  topByViews: PostRow[];
  topByEngagement: PostRow[];
  formats: FormatRow[];
  posts: PostRow[];
  snapshots: SnapshotRow[];
}

export interface BrandOption {
  blogId: number;
  label: string;
  instagram: string | null;
  tiktok: string | null;
}

export interface SyncResult {
  configured: boolean;
  accounts: number;
  synced: number;
  failed: number;
  snapshots: number;
  posts: number;
  errors: { accountId: string; handle: string; error: string }[];
}
