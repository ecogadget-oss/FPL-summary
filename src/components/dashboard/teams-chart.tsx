import { AggregatedTeamTarget } from "@/lib/aggregation/consensus";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

export function TeamsChart({ teams }: { teams: AggregatedTeamTarget[] }) {
    if (teams.length === 0) return null;

    const targets = teams.filter((t) => t.sentimentScore > 0).slice(0, 5);
    const avoid = teams.filter((t) => t.sentimentScore < 0).slice(0, 3);

    // Calculate max score for scaling
    const maxScore = Math.max(...teams.map((t) => Math.abs(t.sentimentScore)), 1);

    return (
        <Card className="bg-[#1e1e24] border-gray-800">
            <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                    Teams to Target
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-3">
                    {targets.map((team) => (
                        <div key={team.team} className="group relative">
                            <div className="flex justify-between text-sm mb-1">
                                <span className="font-semibold text-gray-200">{team.team}</span>
                                <span className="text-green-400 text-xs">
                                    +{team.sentimentScore} Sentiment
                                </span>
                            </div>
                            <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-green-600 to-green-400"
                                    style={{
                                        width: `${(team.sentimentScore / maxScore) * 100}%`,
                                    }}
                                />
                            </div>
                            {/* Tooltip-ish approach via reasoning below */}
                            {team.reasons.length > 0 && (
                                <p className="text-xs text-gray-500 mt-1 line-clamp-1 group-hover:line-clamp-none transition-all">
                                    "{team.reasons[0]}"
                                </p>
                            )}
                        </div>
                    ))}
                </div>

                {avoid.length > 0 && (
                    <div className="pt-4 border-t border-gray-800">
                        <h4 className="text-xs font-semibold text-red-400 mb-3 uppercase tracking-wider">
                            Avoid / Rotation Risk
                        </h4>
                        <div className="space-y-3">
                            {avoid.map((team) => (
                                <div key={team.team} className="text-sm flex justify-between items-center bg-red-950/20 px-2 py-1 rounded">
                                    <span className="text-gray-300">{team.team}</span>
                                    <span className="text-red-500 text-xs flex items-center gap-1">
                                        <ArrowDownRight className="w-3 h-3" />
                                        {team.reasons[0]?.substring(0, 20)}...
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
