import {
  GameweekHeader,
  CaptaincySection,
  TransferMarket,
  StrategySection,
} from "@/components/dashboard";
import { RiskTicker } from "@/components/dashboard/risk-ticker";
import { TeamsChart } from "@/components/dashboard/teams-chart";
import { db } from "@/lib/db";
import { extractedAdvice, videos, channels, analysisRuns } from "@/lib/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { aggregateAdvice } from "@/lib/aggregation";
import { getCurrentAndNextGameweek } from "@/lib/fpl-api";

async function getDashboardData(gameweekId: number) {
  // Get analyzed videos for the specific gameweek
  const adviceData = await db
    .select({
      advice: extractedAdvice,
      video: videos,
      channel: channels,
    })
    .from(extractedAdvice)
    .innerJoin(videos, eq(extractedAdvice.videoId, videos.id))
    .innerJoin(channels, eq(videos.channelId, channels.id))
    .innerJoin(analysisRuns, eq(extractedAdvice.analysisRunId, analysisRuns.id))
    .where(
      and(
        eq(analysisRuns.status, "completed"),
        eq(extractedAdvice.gameweek, gameweekId)
      )
    )
    .orderBy(desc(videos.publishedAt));

  if (adviceData.length === 0) {
    return null;
  }

  // Transform to format expected by aggregation module
  const adviceWithSources = adviceData.map(({ advice, channel }) => ({
    advice,
    sourceName: channel.name,
  }));

  // Use the consensus calculator
  const aggregated = aggregateAdvice(adviceWithSources);

  return {
    gameweek: gameweekId,
    videosAnalyzed: adviceData.length,
    captainCandidates: aggregated.captainPicks.slice(0, 5).map((p, i) => ({
      name: p.name,
      team: p.team,
      position: p.position,
      reason: p.reasons[0] ?? "",
      mentionCount: p.mentionCount,
      totalVideos: p.totalSources,
      priority: i + 1,
    })),
    buys: aggregated.transfersIn.slice(0, 5).map((p) => ({
      name: p.name,
      team: p.team,
      position: p.position,
      price: p.price,
      reason: p.reasons[0] ?? "",
      mentionCount: p.mentionCount,
      totalVideos: p.totalSources,
      priority: "high" as const,
      netSignal: p.netSignal,
    })),
    sells: aggregated.transfersOut.slice(0, 5).map((p) => ({
      name: p.name,
      team: p.team,
      position: p.position,
      price: p.price,
      reason: p.reasons[0] ?? "",
      mentionCount: p.mentionCount,
      totalVideos: p.totalSources,
      priority: "high" as const,
      netSignal: p.netSignal,
    })),
    differentials: aggregated.differentials.slice(0, 5).map((p) => ({
      name: p.name,
      team: p.team,
      position: p.position,
      price: p.price,
      reason: p.reasons[0] ?? "",
      mentionCount: p.mentionCount,
      totalVideos: p.totalSources,
      priority: "medium" as const,
      netSignal: p.netSignal,
    })),
    chipRecommendations: aggregated.chipRecommendations.map((c) => ({
      chip: c.chip,
      recommendation: c.recommendations[0] ?? "",
      timing: c.timings[0],
      mentionCount: c.mentionCount,
      totalVideos: c.totalSources,
    })),
    generalNotes: aggregated.generalNotes.slice(0, 5).map((n) => ({
      content: n.content,
      source: n.source,
      videoTitle: "",
    })),
    risks: aggregated.risks,
    teamTargets: aggregated.teamTargets,
  };
}

interface PageProps {
  searchParams: { [key: string]: string | string[] | undefined };
}

export default async function Home({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;
  const { current, next, all } = await getCurrentAndNextGameweek();

  let targetGameweekId = next?.id ?? current?.id ?? 1;

  if (resolvedParams?.gw) {
    const gwParam = parseInt(resolvedParams.gw as string, 10);
    if (!isNaN(gwParam)) {
      targetGameweekId = gwParam;
    }
  }

  const targetEvent = all.find(e => e.id === targetGameweekId);
  const deadline = targetEvent ? new Date(targetEvent.deadline_time) : new Date();

  const data = await getDashboardData(targetGameweekId);

  if (!data) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <GameweekHeader
            gameweek={targetGameweekId}
            deadline={deadline}
            videosAnalyzed={0}
          />
          <div className="mt-8 rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
              No Analysis Data for Gameweek {targetGameweekId}
            </h2>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              We haven't found any videos discussing GW{targetGameweekId} yet.
            </p>
            <div className="mt-6 flex justify-center gap-4">
              {current && current.id !== targetGameweekId && (
                <a href={`/?gw=${current.id}`} className="text-sm text-emerald-600 hover:underline">
                  Check GW{current.id} ({current.name})
                </a>
              )}
              {next && next.id !== targetGameweekId && (
                <a href={`/?gw=${next.id}`} className="text-sm text-emerald-600 hover:underline">
                  Check GW{next.id} ({next.name})
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Risk Ticker at the top */}
      <RiskTicker risks={data.risks} />

      <div className="mx-auto max-w-6xl px-4 py-8">
        <GameweekHeader
          gameweek={data.gameweek}
          deadline={deadline}
          videosAnalyzed={data.videosAnalyzed}
        />

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Content Area */}
          <div className="lg:col-span-3 space-y-6">
            <CaptaincySection candidates={data.captainCandidates} />

            <TransferMarket
              buys={data.buys}
              sells={data.sells}
              differentials={data.differentials}
            />

            <StrategySection
              chipRecommendations={data.chipRecommendations}
              generalNotes={data.generalNotes}
            />
          </div>

          {/* Sidebar Area */}
          <div className="space-y-6">
            {/* Teams to Target Chart */}
            <TeamsChart teams={data.teamTargets} />

            {/* We can add StrategyCloud here later */}
          </div>
        </div>
      </div>
    </div>
  );
}
