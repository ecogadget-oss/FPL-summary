import { cn } from "@/lib/utils";
import { Users } from "lucide-react";

interface ConsensusMeterProps {
  count: number;
  total: number;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeConfig = {
  sm: {
    container: "gap-1.5",
    bar: "h-1.5",
    text: "text-xs",
    icon: "h-3 w-3",
  },
  md: {
    container: "gap-2",
    bar: "h-2",
    text: "text-sm",
    icon: "h-4 w-4",
  },
  lg: {
    container: "gap-2.5",
    bar: "h-2.5",
    text: "text-base",
    icon: "h-5 w-5",
  },
};

function getConsensusColor(percentage: number): string {
  if (percentage >= 80) return "bg-emerald-500";
  if (percentage >= 60) return "bg-lime-500";
  if (percentage >= 40) return "bg-amber-500";
  if (percentage >= 20) return "bg-orange-500";
  return "bg-red-500";
}

function getConsensusLabel(percentage: number): string {
  if (percentage >= 80) return "Strong consensus";
  if (percentage >= 60) return "Good consensus";
  if (percentage >= 40) return "Mixed views";
  if (percentage >= 20) return "Limited support";
  return "Low consensus";
}

export function ConsensusMeter({
  count,
  total,
  showLabel = true,
  size = "md",
  className,
}: ConsensusMeterProps) {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  const sizes = sizeConfig[size];
  const barColor = getConsensusColor(percentage);

  return (
    <div className={cn("flex flex-col", sizes.container, className)}>
      {/* Header with count */}
      <div className="flex items-center justify-between">
        <div className={cn("flex items-center gap-1 text-zinc-600 dark:text-zinc-400", sizes.text)}>
          <Users className={sizes.icon} />
          <span>
            {count}/{total} analysts
          </span>
        </div>
        {showLabel && (
          <span className={cn("text-zinc-500 dark:text-zinc-500", sizes.text)}>
            {getConsensusLabel(percentage)}
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className={cn("w-full rounded-full bg-zinc-200 dark:bg-zinc-700", sizes.bar)}>
        <div
          className={cn("rounded-full transition-all duration-300", sizes.bar, barColor)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

interface ConsensusDotsProps {
  count: number;
  total: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const dotSizes = {
  sm: "h-2 w-2",
  md: "h-2.5 w-2.5",
  lg: "h-3 w-3",
};

export function ConsensusDots({
  count,
  total,
  size = "md",
  className,
}: ConsensusDotsProps) {
  const dotSize = dotSizes[size];

  return (
    <div className={cn("flex items-center gap-1", className)}>
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "rounded-full transition-colors",
            dotSize,
            i < count
              ? "bg-emerald-500"
              : "bg-zinc-200 dark:bg-zinc-700"
          )}
        />
      ))}
      <span className="ml-1.5 text-xs text-zinc-500 dark:text-zinc-400">
        {count}/{total}
      </span>
    </div>
  );
}
