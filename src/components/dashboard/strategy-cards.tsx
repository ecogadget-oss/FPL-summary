import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Lightbulb, TrendingUp, TrendingDown, Minus } from "lucide-react";

export interface StrategyItem {
  theme: string;
  sentimentScore: number;
  mentions: number;
}

interface StrategyCardsProps {
  strategies: StrategyItem[];
  totalVideos: number;
  className?: string;
}

function getToneLabel(score: number): {
  label: string;
  color: string;
  icon: React.ReactNode;
  borderColor: string;
} {
  if (score > 0) {
    return {
      label: "Encouraged",
      color: "text-emerald-600 bg-emerald-50",
      icon: <TrendingUp className="h-3 w-3" />,
      borderColor: "border-l-emerald-500",
    };
  }
  if (score < 0) {
    return {
      label: "Discouraged",
      color: "text-amber-600 bg-amber-50",
      icon: <TrendingDown className="h-3 w-3" />,
      borderColor: "border-l-amber-500",
    };
  }
  return {
    label: "Mixed",
    color: "text-slate-600 bg-slate-100",
    icon: <Minus className="h-3 w-3" />,
    borderColor: "border-l-slate-300",
  };
}

export function StrategyCards({ strategies, totalVideos, className }: StrategyCardsProps) {
  if (strategies.length === 0) return null;

  return (
    <Card className={cn("border-slate-200 bg-white", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
          <Lightbulb className="h-5 w-5 text-amber-500" />
          Strategy Themes
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {strategies.slice(0, 6).map((strategy) => {
            const tone = getToneLabel(strategy.sentimentScore);
            const percentage = totalVideos > 0
              ? Math.round((strategy.mentions / totalVideos) * 100)
              : 0;

            return (
              <div
                key={strategy.theme}
                className={cn(
                  "rounded-lg border border-slate-200 bg-slate-50 p-3 min-h-[100px]",
                  "border-l-4",
                  tone.borderColor
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-base font-semibold text-slate-900 leading-tight">
                    {strategy.theme}
                  </h4>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium shrink-0",
                      tone.color
                    )}
                  >
                    {tone.icon}
                    {tone.label}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  {percentage}% of videos ({strategy.mentions} mentions)
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
