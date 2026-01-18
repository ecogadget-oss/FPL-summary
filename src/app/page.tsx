import { db } from "@/lib/db";
import { extractedAdvice, videos, channels, analysisRuns } from "@/lib/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { aggregateAdvice } from "@/lib/aggregation";
import { getCurrentAndNextGameweek } from "@/lib/fpl-api";

import { HeroSection } from "@/components/dashboard/hero-section";
import { CaptaincySection } from "@/components/dashboard/captaincy-section";
import { TransferHub } from "@/components/dashboard/transfer-hub";
import { RiskPanel } from "@/components/dashboard/risk-panel";
import { StrategyCards } from "@/components/dashboard/strategy-cards";
import { TLDRFooter } from "@/components/dashboard/tldr-footer";
import { TeamsChart } from "@/components/dashboard/teams-chart";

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

  // Calculate consensus scores for captains
  const captainConsensusScores = aggregated.captainPicks
    .slice(0, 3)
    .map((p) => p.consensusScore);

  return {
    gameweek: gameweekId,
    videosAnalyzed: adviceData.length,

    // Captain data
    captainCandidates: aggregated.captainPicks.slice(0, 5).map((p, i) => ({
      name: p.name,
      team: p.team,
      position: p.position,
      reason: p.reasons[0] ?? "",
      mentionCount: p.mentionCount,
      totalVideos: p.totalSources,
      priority: i + 1,
      consensusScore: p.consensusScore,
    })),
    captainConsensusScores,
    topCaptain: aggregated.captainPicks[0]?.name,

    // Transfer data with full reasons
    buys: aggregated.transfersIn.slice(0, 10).map((p) => ({
      name: p.name,
      team: p.team,
      position: p.position,
      price: p.price,
      reasons: p.reasons,
      mentionCount: p.mentionCount,
      totalVideos: p.totalSources,
      netSignal: p.netSignal,
    })),
    sells: aggregated.transfersOut.slice(0, 10).map((p) => ({
      name: p.name,
      team: p.team,
      position: p.position,
      price: p.price,
      reasons: p.reasons,
      mentionCount: p.mentionCount,
      totalVideos: p.totalSources,
      netSignal: p.netSignal,
    })),
    differentials: aggregated.differentials.slice(0, 5).map((p) => ({
      name: p.name,
      team: p.team,
      position: p.position,
      price: p.price,
      reasons: p.reasons,
      mentionCount: p.mentionCount,
      totalVideos: p.totalSources,
      netSignal: p.netSignal,
    })),

    // Risk data
    risks: aggregated.risks,
    riskPlayerNames: aggregated.risks.map((r) => r.player),

    // Team targets
    teamTargets: aggregated.teamTargets,

    // Strategy themes
    strategies: aggregated.strategies,

    // For TL;DR
    topTransfer: aggregated.transfersIn[0]?.name,
    biggestRisk: aggregated.risks[0]?.player,
    dominantStrategy: aggregated.strategies[0]?.theme,
    topDifferential: aggregated.differentials[0]?.name,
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

  const targetEvent = all.find((e) => e.id === targetGameweekId);
  const deadline = targetEvent
    ? new Date(targetEvent.deadline_time)
    : new Date();

  const data = await getDashboardData(targetGameweekId);

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <HeroSection
            gameweek={targetGameweekId}
            deadline={deadline}
            videosAnalyzed={0}
            captainConsensusScores={[]}
            transferCount={0}
          />
          <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h2 className="text-xl font-semibold text-slate-900">
              No Analysis Data for Gameweek {targetGameweekId}
            </h2>
            <p className="mt-2 text-slate-600">
              We haven't found any videos discussing GW{targetGameweekId} yet.
            </p>
            <div className="mt-6 flex justify-center gap-4">
              {current && current.id !== targetGameweekId && (
                <a
                  href={`/?gw=${current.id}`}
                  className="text-sm text-emerald-600 hover:underline"
                >
                  Check GW{current.id} ({current.name})
                </a>
              )}
              {next && next.id !== targetGameweekId && (
                <a
                  href={`/?gw=${next.id}`}
                  className="text-sm text-emerald-600 hover:underline"
                >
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
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        {/* Hero Section */}
        <HeroSection
          gameweek={data.gameweek}
          deadline={deadline}
          videosAnalyzed={data.videosAnalyzed}
          topCaptain={data.topCaptain}
          captainConsensusScores={data.captainConsensusScores}
          transferCount={data.buys.length + data.sells.length}
        />

        {/* Captaincy Section */}
        <CaptaincySection
          candidates={data.captainCandidates}
          risks={data.riskPlayerNames}
        />

        {/* Transfer Hub */}
        <TransferHub buys={data.buys} sells={data.sells} />

        {/* Risk & Strategy Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <RiskPanel risks={data.risks} />
          <StrategyCards
            strategies={data.strategies}
            totalVideos={data.videosAnalyzed}
          />
        </div>

        {/* Teams Chart (Optional sidebar content moved to main) */}
        {data.teamTargets.length > 0 && (
          <TeamsChart teams={data.teamTargets} />
        )}

        {/* TL;DR Footer */}
        <TLDRFooter
          data={{
            topCaptain: data.topCaptain,
            topTransfer: data.topTransfer,
            biggestRisk: data.biggestRisk,
            dominantStrategy: data.dominantStrategy,
            topDifferential: data.topDifferential,
          }}
        />
      </div>
    </div>
  );
}
