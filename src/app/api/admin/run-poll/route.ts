import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { channels, videos, analysisRuns, extractedAdvice } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getLatestVideos } from "@/lib/youtube";
import { getTranscript } from "@/lib/transcript";
import { generateVideoAnalysis } from "@/lib/ai/analysis";

export const maxDuration = 300; // 5 minutes max

export async function POST() {
  const results: unknown[] = [];

  try {
    // Get all active channels
    const activeChannels = await db
      .select()
      .from(channels)
      .where(eq(channels.active, true));

    if (activeChannels.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No active channels to poll",
      });
    }

    for (const channel of activeChannels) {
      try {
        // Fetch latest videos from YouTube (last 5)
        const latestVideos = await getLatestVideos(
          channel.youtubeChannelId,
          5
        );

        // Get existing video IDs for this channel
        const existingVideoIds = new Set(
          (
            await db
              .select({ youtubeVideoId: videos.youtubeVideoId })
              .from(videos)
              .where(eq(videos.channelId, channel.id))
          ).map((v) => v.youtubeVideoId)
        );

        // Filter to only new videos
        const newVideos = latestVideos.filter(
          (v) => !existingVideoIds.has(v.videoId)
        );

        // Insert new videos and analyze them
        for (const video of newVideos) {
          // Insert video
          const [insertedVideo] = await db
            .insert(videos)
            .values({
              youtubeVideoId: video.videoId,
              title: video.title,
              channelId: channel.id,
              publishedAt: video.publishedAt,
              thumbnailUrl: video.thumbnailUrl,
            })
            .returning();

          // Try to get transcript and analyze
          try {
            const transcript = await getTranscript(video.videoId);

            // Create analysis run
            const [analysisRun] = await db
              .insert(analysisRuns)
              .values({
                videoId: insertedVideo.id,
                status: "processing",
                transcript,
              })
              .returning();

            // Run AI analysis
            const analysis = await generateVideoAnalysis(transcript);

            // Store extracted advice
            await db.insert(extractedAdvice).values({
              analysisRunId: analysisRun.id,
              videoId: insertedVideo.id,
              gameweek: analysis.gameweek,
              captainPicks: analysis.captainPicks,
              transfersIn: analysis.transfersIn,
              transfersOut: analysis.transfersOut,
              differentials: analysis.differentials,
              chipStrategy: analysis.chipStrategy,
              generalNotes: analysis.generalNotes,
            });

            // Mark as completed
            await db
              .update(analysisRuns)
              .set({ status: "completed", completedAt: new Date() })
              .where(eq(analysisRuns.id, analysisRun.id));

            results.push({
              channel: channel.name,
              video: video.title,
              status: "analyzed",
            });
          } catch (err) {
            const message = err instanceof Error ? err.message : "Analysis failed";
            results.push({
              channel: channel.name,
              video: video.title,
              status: "failed",
              error: message,
            });
          }
        }

        if (newVideos.length === 0) {
          results.push({
            channel: channel.name,
            status: "no_new_videos",
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Channel poll failed";
        results.push({
          channel: channel.name,
          status: "error",
          error: message,
        });
      }
    }

    return NextResponse.json({
      success: true,
      results,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
