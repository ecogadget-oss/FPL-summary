import { Card, CardContent } from "@/components/ui/card";
import { AdviceBadge, type AdviceType } from "./advice-badge";
import { cn } from "@/lib/utils";

export interface PlayerCardProps {
  name: string;
  team: string;
  position: "GKP" | "DEF" | "MID" | "FWD";
  photoUrl?: string;
  price?: number;
  adviceType?: AdviceType;
  reason?: string;
  priority?: number;
  className?: string;
  netSignal?: number; // New: +1 (Buy), -1 (Sell)
}

const positionColors: Record<string, string> = {
  GKP: "bg-amber-500",
  DEF: "bg-emerald-500",
  MID: "bg-sky-500",
  FWD: "bg-rose-500",
};

const positionLabels: Record<string, string> = {
  GKP: "GK",
  DEF: "DEF",
  MID: "MID",
  FWD: "FWD",
};

export function PlayerCard({
  name,
  team,
  position,
  photoUrl,
  price,
  adviceType,
  reason,
  priority,
  className,
  netSignal,
}: PlayerCardProps) {
  return (
    <Card
      className={cn(
        "group relative overflow-hidden border-zinc-200 transition-all hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:hover:border-zinc-700",
        className
      )}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Player Photo or Placeholder */}
          <div className="relative flex-shrink-0">
            <div className="h-14 w-14 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-zinc-400">
                  {name.charAt(0)}
                </div>
              )}
            </div>
            {/* Position Badge */}
            <span
              className={cn(
                "absolute -bottom-1 -right-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white",
                positionColors[position]
              )}
            >
              {positionLabels[position]}
            </span>
          </div>

          {/* Player Info */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate font-semibold text-zinc-900 dark:text-zinc-50">
                  {name}
                </h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {team}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                {price && (
                  <span className="flex-shrink-0 text-sm font-medium text-zinc-600 dark:text-zinc-300">
                    £{price.toFixed(1)}m
                  </span>
                )}
                {/* Net Signal Indicator */}
                {netSignal !== undefined && netSignal !== 0 && (
                  <span className={cn(
                    "text-[10px] uppercase font-bold px-1.5 py-0.5 rounded",
                    netSignal > 0 ? "bg-green-500/20 text-green-600 dark:text-green-400" : "bg-red-500/20 text-red-600 dark:text-red-400"
                  )}>
                    {netSignal > 0 ? "Buy Signal" : "Sell Signal"}
                  </span>
                )}
              </div>
            </div>

            {/* Advice Badge */}
            {adviceType && (
              <div className="mt-2">
                <AdviceBadge type={adviceType} priority={priority} />
              </div>
            )}
          </div>
        </div>

        {/* Reason (expandable on hover) */}
        {reason && (
          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
            {reason}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
