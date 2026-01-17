"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlayerCard } from "@/components/fpl/player-card";
import { ConsensusMeter } from "@/components/fpl/consensus-meter";
import { Crown } from "lucide-react";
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
}

interface CaptaincySectionProps {
  candidates: CaptainCandidate[];
  className?: string;
}

export function CaptaincySection({
  candidates,
  className,
}: CaptaincySectionProps) {
  if (candidates.length === 0) {
    return (
      <Card className={cn("border-zinc-200 dark:border-zinc-800", className)}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-500" />
            Captain Picks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-zinc-500 dark:text-zinc-400">
            No captain recommendations yet. Add channels and run analysis.
          </p>
        </CardContent>
      </Card>
    );
  }

  const topPick = candidates[0];
  const otherPicks = candidates.slice(1, 4);

  return (
    <Card className={cn("border-zinc-200 dark:border-zinc-800", className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Crown className="h-5 w-5 text-amber-500" />
          Captain Picks
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Top Captain Pick - Featured */}
        <div className="relative overflow-hidden rounded-lg border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100/50 p-4 dark:border-amber-900 dark:from-amber-950/30 dark:to-amber-900/20">
          <div className="absolute -right-4 -top-4 text-6xl opacity-10">
            👑
          </div>
          <div className="relative">
            <span className="mb-2 inline-block rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">
              #1 PICK
            </span>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                  {topPick.name}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {topPick.team} · {topPick.position}
                </p>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {topPick.reason}
                </p>
              </div>
              <div className="flex-shrink-0 sm:w-48">
                <ConsensusMeter
                  count={topPick.mentionCount}
                  total={topPick.totalVideos}
                  size="md"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Other Captain Options */}
        {otherPicks.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {otherPicks.map((candidate, index) => (
              <PlayerCard
                key={candidate.name}
                name={candidate.name}
                team={candidate.team}
                position={candidate.position}
                photoUrl={candidate.photoUrl}
                adviceType="captain"
                priority={index + 2}
                reason={candidate.reason}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
