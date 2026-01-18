"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip } from "@/components/ui/tooltip";
import { Crown, Shield, Sparkles, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CaptainCandidate {
  name: string;
  team: string;
  position: "GKP" | "DEF" | "MID" | "FWD";
  photoUrl?: string;
  reason: string;
  mentionCount: number;
  totalVideos: number;
  priority: number;
  consensusScore?: number;
}

interface CaptaincySectionProps {
  candidates: CaptainCandidate[];
  risks?: string[]; // Player names that are flagged as risky
  className?: string;
}

function getRankBadge(rank: number) {
  if (rank === 1) return { label: "1st", color: "bg-amber-500 text-white" };
  if (rank === 2) return { label: "2nd", color: "bg-slate-400 text-white" };
  if (rank === 3) return { label: "3rd", color: "bg-amber-700 text-white" };
  return { label: `${rank}th`, color: "bg-slate-300 text-slate-700" };
}

function getSmartBadges(
  candidate: CaptainCandidate,
  risks: string[]
): { label: string; color: string; icon: React.ReactNode }[] {
  const badges: { label: string; color: string; icon: React.ReactNode }[] = [];
  const consensusScore = candidate.consensusScore ??
    (candidate.totalVideos > 0
      ? Math.round((candidate.mentionCount / candidate.totalVideos) * 100)
      : 0);

  // Safe Pick: high consensus
  if (consensusScore > 50) {
    badges.push({
      label: "Safe Pick",
      color: "bg-emerald-100 text-emerald-700",
      icon: <Shield className="h-3 w-3" />,
    });
  }

  // Differential: low mentions
  if (candidate.mentionCount === 1 || consensusScore < 20) {
    badges.push({
      label: "Differential",
      color: "bg-purple-100 text-purple-700",
      icon: <Sparkles className="h-3 w-3" />,
    });
  }

  // High Risk: player is in risk list
  const playerNameLower = candidate.name.toLowerCase();
  const isRisky = risks.some((r) => r.toLowerCase().includes(playerNameLower) || playerNameLower.includes(r.toLowerCase()));
  if (isRisky) {
    badges.push({
      label: "High Risk",
      color: "bg-amber-100 text-amber-700",
      icon: <AlertTriangle className="h-3 w-3" />,
    });
  }

  // Limit to max 2 badges, prioritize: Safe > Differential > Risk
  return badges.slice(0, 2);
}

export function CaptaincySection({
  candidates,
  risks = [],
  className,
}: CaptaincySectionProps) {
  if (candidates.length === 0) {
    return (
      <Card className={cn("border-slate-200 bg-white", className)}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-slate-900">
            <Crown className="h-5 w-5 text-amber-500" />
            Captain Picks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-slate-500">
            No captain recommendations yet. Add channels and run analysis.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Show top 3 candidates
  const topCandidates = candidates.slice(0, 3);

  return (
    <Card className={cn("border-slate-200 bg-white", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
          <Crown className="h-5 w-5 text-amber-500" />
          Captain Picks
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-3">
          {topCandidates.map((candidate, index) => {
            const rank = index + 1;
            const rankBadge = getRankBadge(rank);
            const smartBadges = getSmartBadges(candidate, risks);
            const consensusScore = candidate.consensusScore ??
              (candidate.totalVideos > 0
                ? Math.round((candidate.mentionCount / candidate.totalVideos) * 100)
                : 0);

            return (
              <div
                key={candidate.name}
                className={cn(
                  "relative rounded-lg border transition-shadow hover:shadow-md",
                  rank === 1
                    ? "border-amber-300 bg-gradient-to-br from-amber-50 to-white p-5 md:scale-[1.02]"
                    : "border-slate-200 bg-slate-50 p-4 opacity-95"
                )}
              >
                {/* Rank Badge */}
                <span
                  className={cn(
                    "absolute -top-2 -left-2 rounded-full px-2 py-0.5 text-xs font-bold",
                    rankBadge.color
                  )}
                >
                  {rankBadge.label}
                </span>

                {/* Player Info */}
                <div className="mt-1">
                  <h3 className="text-lg font-bold text-slate-900">
                    {candidate.name}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {candidate.team} · {candidate.position}
                  </p>
                </div>

                {/* Consensus Bar */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Consensus</span>
                    <span className="font-semibold text-slate-700">
                      {consensusScore}%
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        consensusScore > 60
                          ? "bg-emerald-500"
                          : consensusScore > 30
                          ? "bg-amber-500"
                          : "bg-slate-400"
                      )}
                      style={{ width: `${Math.min(consensusScore, 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {candidate.mentionCount} of {candidate.totalVideos} videos
                  </p>
                </div>

                {/* Smart Badges */}
                {smartBadges.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {smartBadges.map((badge, i) => (
                      <span
                        key={i}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                          badge.color
                        )}
                      >
                        {badge.icon}
                        {badge.label}
                      </span>
                    ))}
                  </div>
                )}

                {/* Reason */}
                <Tooltip
                  content={candidate.reason}
                  source={`Source: ${candidate.mentionCount} of ${candidate.totalVideos} videos`}
                >
                  <p className="mt-3 text-sm text-slate-600 line-clamp-2 cursor-help">
                    {candidate.reason}
                  </p>
                </Tooltip>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
