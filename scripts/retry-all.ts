
import { db } from "../src/lib/db";
import { videos, analysisRuns } from "../src/lib/db/schema";
import { eq, isNull, or, notInArray } from "drizzle-orm";
import { inngest } from "../src/lib/inngest/client";

async function retryFailedAnalyses() {
    console.log("🔍 Checking for videos needing analysis...");

    // 1. Get all videos
    const allVideos = await db.select().from(videos);
    console.log(`Found ${allVideos.length} total videos in DB.`);

    // 2. Get all successful analysis runs
    const successfulRuns = await db
        .select()
        .from(analysisRuns)
        .where(eq(analysisRuns.status, "completed"));

    const completedVideoIds = new Set(successfulRuns.map(r => r.videoId));
    console.log(`Found ${completedVideoIds.size} completed analyses.`);

    // 3. Filter videos that are NOT completed
    const videosToAnalyze = allVideos.filter(v => !completedVideoIds.has(v.id));

    if (videosToAnalyze.length === 0) {
        console.log("✅ All videos have been analyzed! Nothing to do.");
        process.exit(0);
    }

    console.log(`🚀 Found ${videosToAnalyze.length} videos needing analysis. Triggering events...`);

    // 4. Send events to Inngest
    const events = videosToAnalyze.map(video => ({
        name: "video/analyze",
        data: { videoId: video.id }
    }));

    // Send in batches of 20
    const BATCH_SIZE = 20;
    for (let i = 0; i < events.length; i += BATCH_SIZE) {
        const batch = events.slice(i, i + BATCH_SIZE);
        await inngest.send(batch);
        console.log(`   - Sent batch ${i / BATCH_SIZE + 1} (${batch.length} events)`);
    }

    console.log("✅ Done! Check Inngest dashboard for progress.");
    process.exit(0);
}

retryFailedAnalyses().catch(console.error);
