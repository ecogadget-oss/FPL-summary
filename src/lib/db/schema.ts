import { pgTable, text, timestamp, boolean, uuid, jsonb, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Channels table - YouTube channels to track
export const channels = pgTable("channels", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  youtubeChannelId: text("youtube_channel_id").notNull().unique(),
  url: text("url").notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Videos table - Individual videos from channels
export const videos = pgTable("videos", {
  id: uuid("id").defaultRandom().primaryKey(),
  youtubeVideoId: text("youtube_video_id").notNull().unique(),
  title: text("title").notNull(),
  channelId: uuid("channel_id")
    .references(() => channels.id, { onDelete: "cascade" })
    .notNull(),
  publishedAt: timestamp("published_at").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const channelsRelations = relations(channels, ({ many }) => ({
  videos: many(videos),
}));

export const videosRelations = relations(videos, ({ one }) => ({
  channel: one(channels, {
    fields: [videos.channelId],
    references: [channels.id],
  }),
}));

// Analysis runs table - tracks AI analysis of videos
export const analysisRuns = pgTable("analysis_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  videoId: uuid("video_id")
    .references(() => videos.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  status: text("status", { enum: ["pending", "processing", "completed", "failed"] })
    .default("pending")
    .notNull(),
  transcript: text("transcript"),
  errorMessage: text("error_message"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// JSONB type definitions for structured advice
export interface CaptainPick {
  playerName: string;
  team: string;
  reason: string;
  priority: number;
}

export interface TransferAdvice {
  playerName: string;
  team: string;
  position: string;
  price?: number;
  reason: string;
  priority: "high" | "medium" | "low";
  signal?: "buy" | "hold" | "sell";
}

export interface ChipStrategy {
  chip?: "wildcard" | "free_hit" | "bench_boost" | "triple_captain";
  recommendation: string;
  timing?: string;
}

export interface RiskFlag {
  player: string;
  type: "rotation" | "minutes" | "injury" | "fixture" | "other";
  detail: string;
}

export interface TeamTarget {
  team: string;
  sentiment: "target" | "avoid";
  reason: string;
}

export interface StrategyTheme {
  theme: string;
  sentiment: "positive" | "neutral" | "negative";
  count: number;
}

// Extracted advice table - structured FPL advice from AI analysis
export const extractedAdvice = pgTable("extracted_advice", {
  id: uuid("id").defaultRandom().primaryKey(),
  analysisRunId: uuid("analysis_run_id")
    .references(() => analysisRuns.id, { onDelete: "cascade" })
    .notNull(),
  videoId: uuid("video_id")
    .references(() => videos.id, { onDelete: "cascade" })
    .notNull(),
  gameweek: integer("gameweek"),
  captainPicks: jsonb("captain_picks").$type<CaptainPick[]>(),
  transfersIn: jsonb("transfers_in").$type<TransferAdvice[]>(),
  transfersOut: jsonb("transfers_out").$type<TransferAdvice[]>(),
  differentials: jsonb("differentials").$type<TransferAdvice[]>(),
  chipStrategy: jsonb("chip_strategy").$type<ChipStrategy>(),
  generalNotes: text("general_notes"),

  // New Analytics Fields
  riskFlags: jsonb("risk_flags").$type<RiskFlag[]>(),
  teamTargets: jsonb("team_targets").$type<TeamTarget[]>(),
  strategyThemes: jsonb("strategy_themes").$type<StrategyTheme[]>(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Type exports
export type Channel = typeof channels.$inferSelect;
export type NewChannel = typeof channels.$inferInsert;
export type Video = typeof videos.$inferSelect;
export type NewVideo = typeof videos.$inferInsert;
export type AnalysisRun = typeof analysisRuns.$inferSelect;
export type NewAnalysisRun = typeof analysisRuns.$inferInsert;
export type ExtractedAdvice = typeof extractedAdvice.$inferSelect;
export type NewExtractedAdvice = typeof extractedAdvice.$inferInsert;
