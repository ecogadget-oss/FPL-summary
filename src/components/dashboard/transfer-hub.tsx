"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowDownUp, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from "lucide-react";

export interface TransferPlayer {
  name: string;
  team: string;
  position: "GKP" | "DEF" | "MID" | "FWD";
  price?: number;
  reasons: string[];
  mentionCount: number;
  totalVideos: number;
  netSignal: number;
}

interface TransferHubProps {
  buys: TransferPlayer[];
  sells: TransferPlayer[];
  className?: string;
}

type TabType = "buy" | "hold" | "sell";

function PlayerPill({
  player,
  signal,
  isExpanded,
  onToggle,
}: {
  player: TransferPlayer;
  signal: TabType;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const signalConfig = {
    buy: { color: "bg-emerald-100 text-emerald-700 border-emerald-200", label: "BUY" },
    hold: { color: "bg-slate-100 text-slate-700 border-slate-200", label: "HOLD" },
    sell: { color: "bg-rose-100 text-rose-700 border-rose-200", label: "SELL" },
  };

  const config = signalConfig[signal];

  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-3 text-left hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-bold border",
              config.color
            )}
          >
            {config.label}
          </span>
          <div>
            <span className="font-semibold text-slate-900">{player.name}</span>
            <span className="ml-2 text-sm text-slate-500">{player.team}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400 font-medium">
            {player.mentionCount}/{player.totalVideos}
          </span>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-slate-100 bg-slate-50 p-3">
          <p className="text-sm font-medium text-slate-700 mb-2">Why?</p>
          <ul className="space-y-1">
            {player.reasons.slice(0, 3).map((reason, i) => (
              <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                <span className="text-slate-400 mt-1">•</span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-400">
            Mentioned in {player.mentionCount} of {player.totalVideos} videos
          </p>
        </div>
      )}
    </div>
  );
}

export function TransferHub({ buys, sells, className }: TransferHubProps) {
  const [activeTab, setActiveTab] = useState<TabType>("buy");
  const [expandedPlayer, setExpandedPlayer] = useState<string | null>(null);

  // Derive HOLD from players with netSignal close to 0 or appearing in both lists
  const buyNames = new Set(buys.map((p) => p.name.toLowerCase()));
  const sellNames = new Set(sells.map((p) => p.name.toLowerCase()));

  const holds: TransferPlayer[] = [];

  // Players in both lists = HOLD
  buys.forEach((player) => {
    if (sellNames.has(player.name.toLowerCase())) {
      holds.push({ ...player, netSignal: 0 });
    }
  });

  // Also include players with netSignal == 0
  [...buys, ...sells].forEach((player) => {
    if (player.netSignal === 0 && !holds.find((h) => h.name === player.name)) {
      holds.push(player);
    }
  });

  // Filter buys to exclude holds
  const filteredBuys = buys.filter(
    (p) => p.netSignal > 0 && !holds.find((h) => h.name === p.name)
  );
  const filteredSells = sells.filter(
    (p) => p.netSignal < 0 && !holds.find((h) => h.name === p.name)
  );

  const tabs: { key: TabType; label: string; icon: React.ReactNode; count: number }[] = [
    { key: "buy", label: "Buy", icon: <TrendingUp className="h-4 w-4" />, count: filteredBuys.length },
    { key: "hold", label: "Hold", icon: <Minus className="h-4 w-4" />, count: holds.length },
    { key: "sell", label: "Sell", icon: <TrendingDown className="h-4 w-4" />, count: filteredSells.length },
  ];

  const getPlayersForTab = (tab: TabType): TransferPlayer[] => {
    switch (tab) {
      case "buy":
        return filteredBuys;
      case "hold":
        return holds;
      case "sell":
        return filteredSells;
    }
  };

  const currentPlayers = getPlayersForTab(activeTab);

  return (
    <Card className={cn("border-slate-200 bg-white", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
          <ArrowDownUp className="h-5 w-5 text-blue-500" />
          Transfer Hub
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Tabs */}
        <div className="flex border-b border-slate-200 mb-4">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                setExpandedPlayer(null);
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
                activeTab === tab.key
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              )}
            >
              {tab.icon}
              {tab.label}
              <span
                className={cn(
                  "ml-1 rounded-full px-2 py-0.5 text-xs",
                  activeTab === tab.key
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Player List */}
        <div className="space-y-2">
          {currentPlayers.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-8">
              No {activeTab} recommendations for this gameweek
            </p>
          ) : (
            currentPlayers.slice(0, 8).map((player) => (
              <PlayerPill
                key={player.name}
                player={player}
                signal={activeTab}
                isExpanded={expandedPlayer === player.name}
                onToggle={() =>
                  setExpandedPlayer(
                    expandedPlayer === player.name ? null : player.name
                  )
                }
              />
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
