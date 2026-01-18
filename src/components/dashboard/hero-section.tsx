"use client";

import { Card, CardContent } from "@/components/ui/card";
import { GameweekNav } from "./gameweek-nav";
import { cn } from "@/lib/utils";
import { Calendar, Users, BarChart3 } from "lucide-react";

interface HeroSectionProps {
  gameweek: number;
  deadline: Date;
  videosAnalyzed: number;
  topCaptain?: string;
  captainConsensusScores: number[]; // Top 3 captain consensus scores
  transferCount: number;
  className?: string;
}

function getConsensusLevel(scores: number[]): {
  label: string;
  color: string;
  description: string;
} {
  if (scores.length === 0) {
    return {
      label: "No Data",
      color: "bg-slate-200",
      description: "Not enough data to determine consensus",
    };
  }

  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;

  if (avg > 60) {
    return {
      label: "High Agreement",
      color: "bg-emerald-500",
      description: "Creators broadly agree on key decisions this week",
    };
  }
  if (avg > 30) {
    return {
      label: "Medium Agreement",
      color: "bg-amber-500",
      description: "Some consensus but opinions are divided",
    };
  }
  return {
    label: "Low Agreement",
    color: "bg-slate-400",
    description: "Wide disagreement — consider multiple perspectives",
  };
}

function generateEditorialSummary(
  topCaptain: string | undefined,
  consensusLevel: string,
  transferCount: number
): string {
  const captainPart = topCaptain
    ? `Creators ${consensusLevel === "High Agreement" ? "broadly agree" : consensusLevel === "Medium Agreement" ? "lean towards" : "are split"} on ${topCaptain} for captaincy`
    : "Captain picks are varied this week";

  const transferPart =
    transferCount > 5
      ? "with active transfer discussion"
      : transferCount > 2
      ? "with moderate transfer activity"
      : "with limited transfer appetite";

  return `${captainPart}, ${transferPart}.`;
}

export function HeroSection({
  gameweek,
  deadline,
  videosAnalyzed,
  topCaptain,
  captainConsensusScores,
  transferCount,
  className,
}: HeroSectionProps) {
  const consensus = getConsensusLevel(captainConsensusScores);
  const summary = generateEditorialSummary(
    topCaptain,
    consensus.label,
    transferCount
  );

  const deadlineFormatted = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(deadline);

  const consensusBgColor =
    consensus.label === "High Agreement"
      ? "bg-emerald-50"
      : consensus.label === "Medium Agreement"
      ? "bg-amber-50"
      : "bg-slate-100";

  return (
    <Card className={cn("border-slate-200 bg-white overflow-hidden", className)}>
      <CardContent className="p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
          {/* Left: Gameweek Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">
                  Fantasy Premier League
                </p>
                <h1 className="text-4xl md:text-5xl font-bold text-slate-900">
                  Gameweek {gameweek}
                </h1>
              </div>
              <GameweekNav currentGameweek={gameweek} />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-slate-400" />
                Deadline: {deadlineFormatted}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-slate-400" />
                {videosAnalyzed} videos analyzed
              </span>
            </div>
          </div>

          {/* Right: Consensus Meter */}
          <div
            className={cn(
              "flex flex-col items-start md:items-end gap-3 p-4 rounded-lg",
              consensusBgColor
            )}
          >
            <div className="flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-slate-400" />
              <span className="text-sm font-medium text-slate-600">
                Consensus Strength
              </span>
            </div>

            {/* Meter */}
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => {
                  const isActive =
                    (consensus.label === "High Agreement" && i <= 2) ||
                    (consensus.label === "Medium Agreement" && i <= 1) ||
                    (consensus.label === "Low Agreement" && i === 0);

                  return (
                    <div
                      key={i}
                      className={cn(
                        "w-8 h-3 rounded-full transition-colors",
                        isActive ? consensus.color : "bg-white/60"
                      )}
                    />
                  );
                })}
              </div>
              <span
                className={cn(
                  "text-sm font-semibold",
                  consensus.label === "High Agreement"
                    ? "text-emerald-600"
                    : consensus.label === "Medium Agreement"
                    ? "text-amber-600"
                    : "text-slate-600"
                )}
              >
                {consensus.label}
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Based on {videosAnalyzed} analyzed videos
            </p>
          </div>
        </div>

        {/* Editorial Summary */}
        <div className="mt-6 pt-6 border-t border-slate-100">
          <p className="text-slate-600 leading-relaxed">
            {summary}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
