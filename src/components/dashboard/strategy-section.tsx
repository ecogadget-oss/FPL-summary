"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lightbulb, Zap, RotateCcw, TrendingUp, Users } from "lucide-react";
import { cn } from "@/lib/utils";

type ChipType = "wildcard" | "free_hit" | "bench_boost" | "triple_captain";

export interface ChipRecommendation {
  chip: ChipType;
  recommendation: string;
  timing?: string;
  mentionCount: number;
  totalVideos: number;
}

export interface StrategyNote {
  content: string;
  source: string;
  videoTitle?: string;
}

interface StrategySectionProps {
  chipRecommendations: ChipRecommendation[];
  generalNotes: StrategyNote[];
  className?: string;
}

const chipConfig: Record<
  ChipType,
  { label: string; icon: typeof Zap; color: string }
> = {
  wildcard: {
    label: "Wildcard",
    icon: RotateCcw,
    color: "text-purple-500 bg-purple-100 dark:bg-purple-900/30",
  },
  free_hit: {
    label: "Free Hit",
    icon: Zap,
    color: "text-amber-500 bg-amber-100 dark:bg-amber-900/30",
  },
  bench_boost: {
    label: "Bench Boost",
    icon: Users,
    color: "text-sky-500 bg-sky-100 dark:bg-sky-900/30",
  },
  triple_captain: {
    label: "Triple Captain",
    icon: TrendingUp,
    color: "text-emerald-500 bg-emerald-100 dark:bg-emerald-900/30",
  },
};

function ChipCard({ chip, recommendation, timing, mentionCount, totalVideos }: ChipRecommendation) {
  const config = chipConfig[chip];
  const Icon = config.icon;

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start gap-3">
        <div className={cn("rounded-lg p-2", config.color)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-zinc-900 dark:text-zinc-50">
              {config.label}
            </h4>
            <span className="text-xs text-zinc-500">
              {mentionCount}/{totalVideos} mentions
            </span>
          </div>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {recommendation}
          </p>
          {timing && (
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
              Timing: {timing}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function StrategySection({
  chipRecommendations,
  generalNotes,
  className,
}: StrategySectionProps) {
  const hasContent = chipRecommendations.length > 0 || generalNotes.length > 0;

  return (
    <Card className={cn("border-zinc-200 dark:border-zinc-800", className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-amber-500" />
          Strategy & Chips
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!hasContent ? (
          <p className="text-center text-zinc-500 dark:text-zinc-400">
            No strategy recommendations yet.
          </p>
        ) : (
          <div className="space-y-6">
            {/* Chip Recommendations */}
            {chipRecommendations.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Chip Strategy
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {chipRecommendations.map((rec) => (
                    <ChipCard key={rec.chip} {...rec} />
                  ))}
                </div>
              </div>
            )}

            {/* General Strategy Notes */}
            {generalNotes.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  General Strategy
                </h3>
                <div className="space-y-2">
                  {generalNotes.slice(0, 5).map((note, index) => (
                    <div
                      key={index}
                      className="rounded-lg border-l-2 border-zinc-300 bg-zinc-50 py-2 pl-4 pr-3 dark:border-zinc-600 dark:bg-zinc-900"
                    >
                      <p className="text-sm text-zinc-700 dark:text-zinc-300">
                        {note.content}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        — {note.source}
                        {note.videoTitle && ` • ${note.videoTitle}`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
