"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AlertTriangle, Clock, Activity, Calendar, HelpCircle } from "lucide-react";

export interface RiskItem {
  player: string;
  type: "rotation" | "minutes" | "injury" | "fixture" | "other";
  details: string[];
  count: number;
  severity: "high" | "medium";
}

interface RiskPanelProps {
  risks: RiskItem[];
  className?: string;
}

function getRiskIcon(type: RiskItem["type"]) {
  switch (type) {
    case "injury":
      return <Activity className="h-4 w-4" />;
    case "rotation":
    case "minutes":
      return <Clock className="h-4 w-4" />;
    case "fixture":
      return <Calendar className="h-4 w-4" />;
    default:
      return <HelpCircle className="h-4 w-4" />;
  }
}

function getRiskLabel(type: RiskItem["type"]) {
  switch (type) {
    case "injury":
      return "Injury";
    case "rotation":
      return "Rotation";
    case "minutes":
      return "Minutes";
    case "fixture":
      return "Fixture";
    default:
      return "Risk";
  }
}

export function RiskPanel({ risks, className }: RiskPanelProps) {
  if (risks.length === 0) return null;

  // Sort by severity (high first) then by count
  const sortedRisks = [...risks].sort((a, b) => {
    if (a.severity === "high" && b.severity !== "high") return -1;
    if (a.severity !== "high" && b.severity === "high") return 1;
    return b.count - a.count;
  });

  return (
    <Card className={cn("border-amber-200 bg-amber-50/50", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          Risk Warnings
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {sortedRisks.slice(0, 8).map((risk, idx) => (
            <div
              key={`${risk.player}-${idx}`}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3",
                risk.severity === "high"
                  ? "border-rose-200 bg-rose-50"
                  : "border-amber-200 bg-amber-50"
              )}
            >
              <div
                className={cn(
                  "mt-0.5 rounded-full p-1.5",
                  risk.severity === "high"
                    ? "bg-rose-200 text-rose-700"
                    : "bg-amber-200 text-amber-700"
                )}
              >
                {getRiskIcon(risk.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-slate-900">
                    {risk.player}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      risk.severity === "high"
                        ? "bg-rose-200 text-rose-800"
                        : "bg-amber-200 text-amber-800"
                    )}
                  >
                    {getRiskLabel(risk.type)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide",
                      risk.severity === "high"
                        ? "bg-rose-600 text-white"
                        : "bg-amber-500 text-white"
                    )}
                  >
                    {risk.severity}
                  </span>
                </div>
                <Tooltip
                  content={risk.details.join(" • ") || "Flagged in analysis"}
                  source={`Mentioned in ${risk.count} ${risk.count === 1 ? "video" : "videos"}`}
                >
                  <p className="mt-1 text-sm text-slate-600 line-clamp-2 cursor-help">
                    {risk.details[0] || "Flagged in analysis"}
                  </p>
                </Tooltip>
                <p className="mt-1 text-xs text-slate-500">
                  Mentioned in {risk.count} {risk.count === 1 ? "video" : "videos"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
