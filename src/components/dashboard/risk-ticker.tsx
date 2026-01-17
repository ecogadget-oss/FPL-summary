"use client";

import { AggregatedRisk } from "@/lib/aggregation/consensus";
import { AlertTriangle, Clock, Activity, Calendar } from "lucide-react";

export function RiskTicker({ risks }: { risks: AggregatedRisk[] }) {
    if (risks.length === 0) return null;

    // Filter for medium/high severity only
    const notableRisks = risks.filter(
        (r) => r.severity === "high" || r.count > 1
    );

    if (notableRisks.length === 0) return null;

    return (
        <div className="w-full bg-amber-950/30 border-y border-amber-900/50 overflow-hidden">
            <div className="flex items-center py-2 animate-scroll whitespace-nowrap">
                <div className="flex items-center gap-8 px-4">
                    {notableRisks.map((risk, idx) => (
                        <div
                            key={`${risk.player}-${idx}`}
                            className="flex items-center gap-2 text-sm text-amber-200"
                        >
                            {risk.type === "injury" && <Activity className="w-4 h-4" />}
                            {risk.type === "rotation" && <Clock className="w-4 h-4" />}
                            {risk.type === "minutes" && <Clock className="w-4 h-4" />}
                            {risk.type === "fixture" && <Calendar className="w-4 h-4" />}
                            <span className="font-bold">{risk.player}:</span>
                            <span className="opacity-90">
                                {risk.details[0] || "Risk Warning"}
                            </span>
                        </div>
                    ))}
                    {/* Duplicate for seamless scrolling effect if list is short */}
                    {notableRisks.length < 5 &&
                        notableRisks.map((risk, idx) => (
                            <div
                                key={`dup-${risk.player}-${idx}`}
                                className="flex items-center gap-2 text-sm text-amber-200"
                            >
                                <div className="w-1 h-1 rounded-full bg-amber-500/50 mx-2" />
                                <span className="font-bold">{risk.player}:</span>
                                <span className="opacity-90">
                                    {risk.details[0] || "Risk Warning"}
                                </span>
                            </div>
                        ))}
                </div>
            </div>
            <style jsx>{`
        .animate-scroll {
          animation: scroll 20s linear infinite;
        }
        @keyframes scroll {
          0% {
            transform: translateX(100%);
          }
          100% {
            transform: translateX(-100%);
          }
        }
      `}</style>
        </div>
    );
}
