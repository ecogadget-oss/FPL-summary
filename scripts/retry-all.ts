
import dotenv from "dotenv";
import { Inngest } from "inngest";

dotenv.config({ path: ".env.local" });

// Fallback for DB URL fixes
if (process.env.DATABASE_URL) {
    process.env.DATABASE_URL = process.env.DATABASE_URL.replace("localhost", "127.0.0.1");
}

async function forceReanalyzeAll() {
    console.log("🧨 STARTING FORCE RE-ANALYSIS OF ALL VIDEOS...");

    // 1. Setup specific local client
    const inngest = new Inngest({
        id: "fpl-summary-script",
        name: "Script Runner",
        baseUrl: "http://127.0.0.1:8288", // Force local dev server
        eventKey: "local"
    });

    // 2. Dynamic imports for DB
    const { db } = await import("../src/lib/db");
    const { videos, analysisRuns, extractedAdvice } = await import("../src/lib/db/schema");

    // 3. Delete existing analysis (extracted_advice first due to FK constraint)
    console.log("🔥 Deleting existing analysis history...");
    try {
        await db.delete(extractedAdvice);
        console.log("✅ Extracted advice wiped.");
        await db.delete(analysisRuns);
        console.log("✅ Analysis runs wiped.");
    } catch (e: any) {
        console.error("❌ Failed to wipe history:", e.message);
        process.exit(1);
    }

    // 4. Get all videos
    const allVideos = await db.select().from(videos);
    console.log(`Found ${allVideos.length} total videos to re-analyze.`);

    if (allVideos.length === 0) {
        console.log("❌ No videos found in DB.");
        process.exit(0);
    }

    console.log(`🚀 Triggering ${allVideos.length} analysis jobs...`);

    // 5. Send events
    const events = allVideos.map(video => ({
        name: "video/analyze",
        data: { videoId: video.id }
    }));

    const BATCH_SIZE = 50;
    for (let i = 0; i < events.length; i += BATCH_SIZE) {
        const batch = events.slice(i, i + BATCH_SIZE);
        await inngest.send(batch);
        console.log(`   - Sent batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} events)`);
    }

    console.log("✅ Done! All videos have been re-queued.");
    console.log("👉 Watch the Inngest dashboard: http://127.0.0.1:8288");
    process.exit(0);
}

forceReanalyzeAll().catch(console.error);
