"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlayerCard } from "@/components/fpl/player-card";
import { ConsensusDots } from "@/components/fpl/consensus-meter";
import { TrendingUp, TrendingDown, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TransferCandidate {
  name: string;
  team: string;
  position: "GKP" | "DEF" | "MID" | "FWD";
  photoUrl?: string;
  price?: number;
  reason: string;
  mentionCount: number;
  totalVideos: number;
  priority: "high" | "medium" | "low";
}

interface TransferColumnProps {
  title: string;
  icon: React.ReactNode;
  players: TransferCandidate[];
  type: "buy" | "sell" | "differential";
  emptyMessage: string;
}

function TransferColumn({
  title,
  icon,
  players,
  type,
  emptyMessage,
}: TransferColumnProps) {
  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-50">
        {icon}
        {title}
        {players.length > 0 && (
          <span className="ml-auto text-sm font-normal text-zinc-500">
            {players.length}
          </span>
        )}
      </h3>

      {players.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-200 p-4 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          {emptyMessage}
        </p>
      ) : (
        <div className="space-y-2">
          {players.slice(0, 5).map((player) => (
            <div
              key={player.name}
              className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-zinc-900 dark:text-zinc-50">
                      {player.name}
                    </span>
                    {player.price && (
                      <span className="text-xs text-zinc-500">
                        £{player.price.toFixed(1)}m
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {player.team} · {player.position}
                  </p>
                </div>
                <ConsensusDots
                  count={player.mentionCount}
                  total={player.totalVideos}
                  size="sm"
                />
              </div>
              <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                {player.reason}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface TransferMarketProps {
  buys: TransferCandidate[];
  sells: TransferCandidate[];
  differentials: TransferCandidate[];
  className?: string;
}

export function TransferMarket({
  buys,
  sells,
  differentials,
  className,
}: TransferMarketProps) {
  return (
    <Card className={cn("border-zinc-200 dark:border-zinc-800", className)}>
      <CardHeader>
        <CardTitle>Transfer Market</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 md:grid-cols-3">
          <TransferColumn
            title="Top Buys"
            icon={<TrendingUp className="h-4 w-4 text-emerald-500" />}
            players={buys}
            type="buy"
            emptyMessage="No buy recommendations"
          />
          <TransferColumn
            title="Top Sells"
            icon={<TrendingDown className="h-4 w-4 text-red-500" />}
            players={sells}
            type="sell"
            emptyMessage="No sell recommendations"
          />
          <TransferColumn
            title="Differentials"
            icon={<Sparkles className="h-4 w-4 text-purple-500" />}
            players={differentials}
            type="differential"
            emptyMessage="No differentials found"
          />
        </div>
      </CardContent>
    </Card>
  );
}
