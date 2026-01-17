import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Sparkles, Star } from "lucide-react";

export type AdviceType = "buy" | "sell" | "differential" | "captain";
export type PriorityLevel = "high" | "medium" | "low";

interface AdviceBadgeProps {
  type: AdviceType;
  priority?: number | PriorityLevel;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const badgeConfig: Record<
  AdviceType,
  {
    label: string;
    icon: typeof TrendingUp;
    colors: string;
  }
> = {
  buy: {
    label: "Buy",
    icon: TrendingUp,
    colors:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  sell: {
    label: "Sell",
    icon: TrendingDown,
    colors: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
  differential: {
    label: "Differential",
    icon: Sparkles,
    colors:
      "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  },
  captain: {
    label: "Captain",
    icon: Star,
    colors:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
};

const sizeConfig = {
  sm: {
    container: "px-1.5 py-0.5 text-xs gap-1",
    icon: "h-3 w-3",
  },
  md: {
    container: "px-2 py-1 text-sm gap-1.5",
    icon: "h-3.5 w-3.5",
  },
  lg: {
    container: "px-2.5 py-1.5 text-sm gap-2",
    icon: "h-4 w-4",
  },
};

export function AdviceBadge({
  type,
  priority,
  showLabel = true,
  size = "md",
  className,
}: AdviceBadgeProps) {
  const config = badgeConfig[type];
  const sizes = sizeConfig[size];
  const Icon = config.icon;

  // Convert numeric priority to label for captains
  const priorityLabel =
    typeof priority === "number" && type === "captain"
      ? `#${priority}`
      : typeof priority === "string"
        ? priority.charAt(0).toUpperCase()
        : null;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        config.colors,
        sizes.container,
        className
      )}
    >
      <Icon className={sizes.icon} />
      {showLabel && <span>{config.label}</span>}
      {priorityLabel && (
        <span className="ml-0.5 opacity-75">{priorityLabel}</span>
      )}
    </span>
  );
}

interface AdviceBadgeGroupProps {
  types: AdviceType[];
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function AdviceBadgeGroup({
  types,
  size = "sm",
  className,
}: AdviceBadgeGroupProps) {
  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {types.map((type) => (
        <AdviceBadge key={type} type={type} size={size} showLabel={false} />
      ))}
    </div>
  );
}
