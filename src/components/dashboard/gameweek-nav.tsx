"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface GameweekNavProps {
  currentGameweek: number;
  minGameweek?: number;
  maxGameweek?: number;
  className?: string;
}

export function GameweekNav({
  currentGameweek,
  minGameweek = 1,
  maxGameweek = 38,
  className,
}: GameweekNavProps) {
  const router = useRouter();

  const handlePrevious = () => {
    if (currentGameweek > minGameweek) {
      router.push(`/?gw=${currentGameweek - 1}`);
    }
  };

  const handleNext = () => {
    if (currentGameweek < maxGameweek) {
      router.push(`/?gw=${currentGameweek + 1}`);
    }
  };

  const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gw = parseInt(e.target.value, 10);
    if (!isNaN(gw)) {
      router.push(`/?gw=${gw}`);
    }
  };

  const gameweeks = Array.from(
    { length: maxGameweek - minGameweek + 1 },
    (_, i) => minGameweek + i
  );

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {/* Previous Button */}
      <button
        onClick={handlePrevious}
        disabled={currentGameweek <= minGameweek}
        className={cn(
          "p-2 rounded-lg border transition-colors",
          currentGameweek > minGameweek
            ? "border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
            : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
        )}
        aria-label="Previous gameweek"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {/* Dropdown Selector */}
      <select
        value={currentGameweek}
        onChange={handleSelect}
        className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 cursor-pointer"
      >
        {gameweeks.map((gw) => (
          <option key={gw} value={gw}>
            GW{gw}
          </option>
        ))}
      </select>

      {/* Next Button */}
      <button
        onClick={handleNext}
        disabled={currentGameweek >= maxGameweek}
        className={cn(
          "p-2 rounded-lg border transition-colors",
          currentGameweek < maxGameweek
            ? "border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
            : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
        )}
        aria-label="Next gameweek"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
