import { inngest } from "./client";
import { db } from "@/lib/db";
import { channels, videos, analysisRuns, extractedAdvice } from "@/lib/db/schema";
import { eq, inArray } from "drizzle-orm";
import { getLatestVideos } from "@/lib/youtube";
import { getTranscript } from "@/lib/transcript";
import { generateVideoAnalysis } from "@/lib/ai/analysis";

/**
 * Polls all active channels for new videos
 * Runs every 6 hours via cron schedule
 */
export const pollNewVideos = inngest.createFunction(
  {
    id: "poll-new-videos",
    name: "Poll New Videos",
  },
  [
    { cron: "0 */6 * * *" }, // Every 6 hours
    { event: "admin/poll" }, // Manual trigger
  ],
  async ({ step }) => {
    // Step 1: Get all active channels
    const activeChannels = await step.run("get-active-channels", async () => {
      return db.select().from(channels).where(eq(channels.active, true));
    });

    if (activeChannels.length === 0) {
      return { message: "No active channels to poll" };
    }

    // Step 2: Poll each channel for new videos
    const results = await Promise.all(
      activeChannels.map(async (channel) => {
        return step.run(`poll-channel-${channel.id}`, async () => {
          try {
            // Get the most recent video for this channel to determine cutoff
            const existingVideos = await db
              .select()
              .from(videos)
              .where(eq(videos.channelId, channel.id))
              .orderBy(videos.publishedAt)
              .limit(1);

            const publishedAfter = existingVideos[0]?.publishedAt;

            // Fetch latest videos from YouTube
            const latestVideos = await getLatestVideos(
              channel.youtubeChannelId,
              10,
              publishedAfter
            );

            // Filter out videos we already have
            const existingVideoIds = new Set(
              (
                await db
                  .select({ youtubeVideoId: videos.youtubeVideoId })
                  .from(videos)
                  .where(eq(videos.channelId, channel.id))
              ).map((v) => v.youtubeVideoId)
            );

            const newVideos = latestVideos.filter(
              (v) => !existingVideoIds.has(v.videoId)
            );

            // Insert new videos and get their IDs
            const insertedVideoIds: string[] = [];
            if (newVideos.length > 0) {
              const inserted = await db
                .insert(videos)
                .values(
                  newVideos.map((video) => ({
                    youtubeVideoId: video.videoId,
                    title: video.title,
                    channelId: channel.id,
                    publishedAt: video.publishedAt,
                    thumbnailUrl: video.thumbnailUrl,
                  }))
                )
                .returning({ id: videos.id });

              insertedVideoIds.push(...inserted.map((v) => v.id));
            }

            // Backfill: Also include existing videos in the "inserted" list if we want to retry them
            // This ensures that if we have the video in DB but analysis failed/missing, we trigger it again
            latestVideos.forEach((v) => {
              // If it was already in DB (so existingVideoIds has it), we need to resolve its internal ID
              if (existingVideoIds.has(v.videoId)) {
                // We need to fetch the internal ID for these specific videos to trigger analysis
                // NOTE: This is skipped to avoid complexity in this single step. 
                // Instead, we will rely on a separate "retry-failed" step or manual trigger if needed.
                // BUT, the user specifically needs this to work now.
                // So let's do a quick lookup for just these 10 videos.
              }
            });

            // BETTER STRATEGY: 
            // Since we know "insertedVideoIds" drives the next step, let's just make sure we capture IDs 
            // for ALL videos returned by `latestVideos`, even if they were already in the DB.

            const allInternalIds: string[] = [...insertedVideoIds];

            // If we have videos that were NOT inserted (because they existed), we need their internal IDs too
            const keptExistingVideoIds = latestVideos
              .filter(v => existingVideoIds.has(v.videoId))
              .map(v => v.videoId);

            if (keptExistingVideoIds.length > 0) {
              const existingRows = await db
                .select({ id: videos.id, youtubeVideoId: videos.youtubeVideoId })
                .from(videos)
                .where(inArray(videos.youtubeVideoId, keptExistingVideoIds));

              allInternalIds.push(...existingRows.map(r => r.id));
            }

            return {
              channelId: channel.id,
              channelName: channel.name,
              newVideosCount: newVideos.length,
              insertedVideoIds: allInternalIds, // Return ALL relevant IDs for analysis trigger
            };
          } catch (error) {
            const message =
              error instanceof Error ? error.message : "Unknown error";
            return {
              channelId: channel.id,
              channelName: channel.name,
              error: message,
            };
          }
        });
      })
    );

    // Step 3: Trigger analysis for all videos retrieved (new + existing)
    const allVideoIds = results.flatMap((r) =>
      "insertedVideoIds" in r ? r.insertedVideoIds : []
    );

    if (allVideoIds.length > 0) {
      // Send in smaller batches to be safe
      const BATCH_SIZE = 5;
      for (let i = 0; i < allVideoIds.length; i += BATCH_SIZE) {
        const batch = allVideoIds.slice(i, i + BATCH_SIZE);
        await step.sendEvent(
          `trigger-analysis-batch-${i}`,
          batch.map((videoId) => ({
            name: "video/analyze",
            data: { videoId },
          }))
        );
      }
    }

    // Summarize results
    const totalNewVideos = results.reduce((sum, r) => {
      return sum + ("newVideosCount" in r ? r.newVideosCount : 0);
    }, 0);

    const errors = results.filter((r) => "error" in r);

    return {
      channelsPolled: activeChannels.length,
      totalNewVideos,
      errors: errors.length,
      analysisTriggered: allVideoIds.length,
      results,
    };
  }
);

/**
 * Analyzes a single video - fetches transcript and runs AI analysis
 * Triggered by video/analyze event
 */
export const analyzeVideo = inngest.createFunction(
  {
    id: "analyze-video",
    name: "Analyze Video",
    retries: 2,
    concurrency: {
      limit: 5, // Process 5 in parallel
    },
    rateLimit: {
      key: "event.name",
      limit: 50, // Max 50 requests
      period: "1m", // per 1 minute
    },
  },
  { event: "video/analyze" },
  async ({ event, step }) => {
    const { videoId } = event.data as { videoId: string };

    // Step 1: Get video details
    const video = await step.run("get-video", async () => {
      const results = await db
        .select()
        .from(videos)
        .where(eq(videos.id, videoId))
        .limit(1);
      return results[0];
    });

    if (!video) {
      return { error: "Video not found", videoId };
    }

    // Step 2: Create or update analysis run record
    const analysisRun = await step.run("create-analysis-run", async () => {
      // Check for existing run
      const existing = await db
        .select()
        .from(analysisRuns)
        .where(eq(analysisRuns.videoId, videoId))
        .limit(1);

      if (existing.length > 0) {
        const run = existing[0];
        // If failed, reset to processing to retry
        if (run.status === "failed") {
          const [updated] = await db
            .update(analysisRuns)
            .set({
              status: "processing",
              errorMessage: null,
              createdAt: new Date(), // touch timestamp
            })
            .where(eq(analysisRuns.id, run.id))
            .returning();
          return updated;
        }
        // If already processing or completed, return it (idempotency)
        return run;
      }

      // Create new
      const [run] = await db
        .insert(analysisRuns)
        .values({
          videoId,
          status: "processing",
        })
        .returning();
      return run;
    });

    // If we picked up an existing completed run, skip work
    if (analysisRun.status === "completed") {
      return {
        success: true,
        videoId,
        status: "skipped_already_completed",
      };
    }

    // Step 3: Fetch transcript
    const transcript = await step.run("fetch-transcript", async () => {
      try {
        return await getTranscript(video.youtubeVideoId);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to fetch transcript";
        // Update analysis run with error
        await db
          .update(analysisRuns)
          .set({
            status: "failed",
            errorMessage: message,
          })
          .where(eq(analysisRuns.id, analysisRun.id));
        throw error;
      }
    });

    // Step 4: Store transcript
    await step.run("store-transcript", async () => {
      await db
        .update(analysisRuns)
        .set({ transcript })
        .where(eq(analysisRuns.id, analysisRun.id));
    });

    // Step 5: Run AI analysis
    const analysis = await step.run("run-ai-analysis", async () => {
      try {
        return await generateVideoAnalysis(transcript);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "AI analysis failed";
        await db
          .update(analysisRuns)
          .set({
            status: "failed",
            errorMessage: message,
          })
          .where(eq(analysisRuns.id, analysisRun.id));
        throw error;
      }
    });

    // Step 6: Store extracted advice
    await step.run("store-advice", async () => {
      await db.insert(extractedAdvice).values({
        analysisRunId: analysisRun.id,
        videoId,
        gameweek: analysis.gameweek,
        captainPicks: analysis.captainPicks,
        transfersIn: analysis.transfersIn,
        transfersOut: analysis.transfersOut,
        differentials: analysis.differentials,
        chipStrategy: analysis.chipStrategy,
        generalNotes: analysis.generalNotes,
        riskFlags: analysis.riskFlags,
        teamTargets: analysis.teamTargets,
        strategyThemes: analysis.strategyThemes,
      });

      // Mark analysis as completed
      await db
        .update(analysisRuns)
        .set({
          status: "completed",
          completedAt: new Date(),
        })
        .where(eq(analysisRuns.id, analysisRun.id));
    });

    return {
      success: true,
      videoId,
      videoTitle: video.title,
      analysisRunId: analysisRun.id,
      gameweek: analysis.gameweek,
      captainPicks: analysis.captainPicks.length,
      transfersIn: analysis.transfersIn.length,
      transfersOut: analysis.transfersOut.length,
    };
  }
);
