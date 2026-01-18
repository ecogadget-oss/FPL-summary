"use client";

import { AggregatedTeamTarget } from "@/lib/aggregation/consensus";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip } from "@/components/ui/tooltip";
import { Target, ArrowDownRight } from "lucide-react";

export function TeamsChart({ teams }: { teams: AggregatedTeamTarget[] }) {
  if (teams.length === 0) return null;

  const targets = teams.filter((t) => t.sentimentScore > 0).slice(0, 5);
  const avoid = teams.filter((t) => t.sentimentScore < 0).slice(0, 3);

  // Calculate max score for scaling
  const maxScore = Math.max(...teams.map((t) => Math.abs(t.sentimentScore)), 1);

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
          <Target className="h-5 w-5 text-blue-500" />
          Teams to Target
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Section Caption */}
        <p className="text-xs text-slate-500 mb-4 -mt-1">
          Based on creator sentiment, not fixture data
        </p>

        {/* Target Teams */}
        <div className="space-y-3">
          {targets.map((team) => (
            <div key={team.team} className="group relative">
              <div className="flex justify-between text-sm mb-1">
                <span className="font-semibold text-slate-900">{team.team}</span>
                <span className="text-emerald-600 text-xs font-medium">
                  +{team.sentimentScore} Sentiment
                </span>
              </div>
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{
                    width: `${(team.sentimentScore / maxScore) * 100}%`,
                  }}
                />
              </div>
              {team.reasons.length > 0 && (
                <Tooltip
                  content={team.reasons.join(" • ")}
                  source={`${team.reasons.length} creator${team.reasons.length > 1 ? "s" : ""} mentioned`}
                >
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1 cursor-help">
                    "{team.reasons[0]}"
                  </p>
                </Tooltip>
              )}
            </div>
          ))}
        </div>

        {/* Avoid Teams */}
        {avoid.length > 0 && (
          <div className="pt-4 border-t border-slate-200">
            <h4 className="text-xs font-semibold text-rose-600 mb-3 uppercase tracking-wider">
              Avoid / Rotation Risk
            </h4>
            <div className="space-y-2">
              {avoid.map((team) => (
                <Tooltip
                  key={team.team}
                  content={team.reasons.join(" • ") || "Avoid this team"}
                  source={`${team.reasons.length} creator${team.reasons.length > 1 ? "s" : ""} mentioned`}
                >
                  <div className="text-sm flex justify-between items-center bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg cursor-help">
                    <span className="text-slate-900 font-medium">{team.team}</span>
                    <span className="text-rose-600 text-xs flex items-center gap-1">
                      <ArrowDownRight className="w-3 h-3" />
                      {team.reasons[0]?.substring(0, 25)}
                      {team.reasons[0]?.length > 25 ? "..." : ""}
                    </span>
                  </div>
                </Tooltip>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
