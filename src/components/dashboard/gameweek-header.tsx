import { Calendar, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface GameweekHeaderProps {
  gameweek: number;
  deadline?: Date;
  videosAnalyzed?: number;
  className?: string;
}

function formatDeadline(date: Date): string {
  const now = new Date();
  const diff = date.getTime() - now.getTime();

  if (diff < 0) return "Deadline passed";

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  if (days > 0) {
    return `${days}d ${hours}h remaining`;
  }

  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m remaining`;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function GameweekHeader({
  gameweek,
  deadline,
  videosAnalyzed,
  className,
}: GameweekHeaderProps) {
  return (
    <header
      className={cn(
        "relative overflow-hidden rounded-xl border border-zinc-200 bg-gradient-to-br from-zinc-50 to-zinc-100 p-6 dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-950",
        className
      )}
    >
      {/* Background decoration */}
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl" />
      <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-sky-500/10 blur-2xl" />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Gameweek Title */}
        <div>
          <p className="text-sm font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            FPL Analysis Dashboard
          </p>
          <div className="mt-1 flex items-center gap-3">
            <a
              href={`/?gw=${Math.max(1, gameweek - 1)}`}
              className="rounded-full p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 transition-colors"
              title="Previous Gameweek"
            >
              <ChevronLeft className="w-6 h-6" />
            </a>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 sm:text-4xl">
              Gameweek {gameweek}
            </h1>
            <a
              href={`/?gw=${gameweek + 1}`}
              className="rounded-full p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 transition-colors"
              title="Next Gameweek"
            >
              <ChevronRight className="w-6 h-6" />
            </a>
          </div>
          {videosAnalyzed !== undefined && (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Based on {videosAnalyzed} video{videosAnalyzed !== 1 ? "s" : ""} analyzed
            </p>
          )}
        </div>

        {/* Deadline Info */}
        {deadline && (
          <div className="flex flex-col items-start gap-1 rounded-lg border border-zinc-200 bg-white/50 px-4 py-3 backdrop-blur-sm dark:border-zinc-700 dark:bg-zinc-800/50 sm:items-end">
            <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
              <Calendar className="h-4 w-4" />
              <span>{formatDate(deadline)}</span>
            </div>
            <div className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-50">
              <Clock className="h-4 w-4 text-amber-500" />
              <span>{formatDeadline(deadline)}</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
