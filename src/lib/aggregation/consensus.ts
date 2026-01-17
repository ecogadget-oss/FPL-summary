
import type {
  CaptainPick,
  TransferAdvice,
  ChipStrategy,
  ExtractedAdvice,
} from "@/lib/db/schema";

import { get } from "fast-levenshtein";

// Normalized player key for deduplication
function normalizePlayerName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z\s]/g, "")
    .replace(/\s+/g, " ");
}

/**
 * Returns the canonical standardized name if a known override exists.
 * Otherwise returns the normalized name.
 */
function getCanonicalName(name: string): string {
  const normalized = normalizePlayerName(name);

  const overrides: Record<string, string> = {
    "echitique": "hugo ekitike",
    "ekitike": "hugo ekitike",
    "hugo ekitike": "hugo ekitike",
    "kun": "sergio aguero",
    "aguero": "sergio aguero",
    "erling": "erling haaland",
    "haaland": "erling haaland",
    "salah": "mohamed salah",
    "mo salah": "mohamed salah",
    "trent": "trent alexander-arnold",
    "taa": "trent alexander-arnold",
    "kdb": "kevin de bruyne",
    "de bruyne": "kevin de bruyne",
  };

  // Check strict overrides first
  if (overrides[normalized]) return overrides[normalized];

  // Check partial overrides (substrings)
  for (const [bad, good] of Object.entries(overrides)) {
    if (normalized.includes(bad)) return good;
  }

  return normalized;
}

/**
 * Finds a matching key in the existing map based on:
 * 1. Exact match
 * 2. Containment (e.g. "Haaland" inside "Erling Haaland")
 * 3. Fuzzy Levenshtein distance
 */
function findExistingKey(
  targetCanonical: string,
  existingKeys: Iterable<string>
): string | null {

  for (const existingKey of existingKeys) {
    if (existingKey === targetCanonical) return existingKey;

    const targetWords = targetCanonical.split(" ");
    const existingWords = existingKey.split(" ");

    // 2. Containment (One is subset of another)
    // We only care if we match an existing key.

    // Case A: target is subset of existing (e.g. key="erling haaland", target="haaland")
    // If the canonicalization missed "haaland" -> "erling haaland", this catches it.
    const targetIsDatSet = targetWords.every(w => existingKey.includes(w) || existingWords.some(ew => get(w, ew) <= 1));
    if (targetIsDatSet && existingKey.length >= targetCanonical.length) return existingKey;

    // Case B: existing is subset of target (e.g. key="haaland", target="erling haaland")
    // If this happens, we found a "match", but the existing key is technically "inferior".
    // ideally we should migrate the map entry to the new key, but that's complex.
    // We will just return the existing key to group them.
    const existingIsSubset = existingWords.every(w => targetCanonical.includes(w) || targetWords.some(tw => get(w, tw) <= 1));
    if (existingIsSubset) return existingKey;

    // 3. Fuzzy Match
    const distance = get(targetCanonical, existingKey);
    let threshold = 1;
    if (targetCanonical.length > 4) threshold = 2;
    if (targetCanonical.length > 8) threshold = 3;

    if (distance <= threshold) {
      return existingKey;
    }
  }
  return null;
}

export interface AggregatedPlayer {
  name: string;
  team: string;
  position: "GKP" | "DEF" | "MID" | "FWD";
  price?: number;
  mentionCount: number;
  totalSources: number;
  consensusScore: number; // 0-100
  reasons: string[];
  sources: string[];
}

export interface AggregatedCaptain extends AggregatedPlayer {
  averagePriority: number;
}

export interface AggregatedChip {
  chip: "wildcard" | "free_hit" | "bench_boost" | "triple_captain";
  mentionCount: number;
  totalSources: number;
  consensusScore: number;
  recommendations: string[];
  timings: string[];
}

export interface AggregatedAdvice {
  gameweek: number | null;
  totalVideosAnalyzed: number;
  captainPicks: AggregatedCaptain[];
  transfersIn: AggregatedPlayer[];
  transfersOut: AggregatedPlayer[];
  differentials: AggregatedPlayer[];
  chipRecommendations: AggregatedChip[];
  generalNotes: { content: string; source: string }[];
}

interface AdviceWithSource {
  advice: ExtractedAdvice;
  sourceName: string;
}

/**
 * Calculates consensus score (0-100) based on mention ratio
 */
function calculateConsensusScore(mentions: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((mentions / total) * 100);
}

/**
 * Aggregates captain picks across multiple sources
 */
function aggregateCaptains(
  data: AdviceWithSource[]
): AggregatedCaptain[] {
  const playerMap = new Map<
    string,
    {
      name: string;
      team: string;
      reasons: string[];
      sources: Set<string>;
      totalPriority: number;
      count: number;
    }
  >();

  for (const { advice, sourceName } of data) {
    if (!advice.captainPicks || !Array.isArray(advice.captainPicks)) continue;

    for (const pick of advice.captainPicks as CaptainPick[]) {
      // 1. Get Canonical Name (e.g. "echitique" -> "hugo ekitike")
      const canonicalName = getCanonicalName(pick.playerName);

      // 2. Try to find if this player is already in the map (fuzzy / substring)
      let key = findExistingKey(canonicalName, playerMap.keys());

      // 3. If not found, use the canonical name as the new key
      if (!key) {
        key = canonicalName;
      }

      const existing = playerMap.get(key);

      if (existing) {
        existing.count++;
        existing.reasons.push(pick.reason);
        existing.sources.add(sourceName);
        existing.totalPriority += pick.priority;

        // Update display name if the new one is 'better' (e.g. capitalized nicely)
        // OR simply if our current key matches canonical, maybe we want to stick to the Title Case from input?
        // Let's bias towards longer names being better display names
        if (pick.playerName.length > existing.name.length) {
          existing.name = pick.playerName;
        }
      } else {
        playerMap.set(key, {
          name: pick.playerName, // Start with whatever formatting provided (e.g. "Echitique")
          team: pick.team,
          reasons: [pick.reason],
          sources: new Set([sourceName]),
          totalPriority: pick.priority,
          count: 1,
        });
      }
    }
  }

  const totalSources = data.length;

  return Array.from(playerMap.values())
    .map((p) => ({
      name: p.name,
      team: p.team,
      position: "MID" as const, // Default, captains are usually mids/fwds
      mentionCount: p.count,
      totalSources,
      consensusScore: calculateConsensusScore(p.sources.size, totalSources),
      reasons: p.reasons,
      sources: Array.from(p.sources),
      averagePriority: p.totalPriority / p.count,
    }))
    .sort((a, b) => {
      // Sort by consensus score first, then by average priority
      if (b.consensusScore !== a.consensusScore) {
        return b.consensusScore - a.consensusScore;
      }
      return a.averagePriority - b.averagePriority;
    });
}

/**
 * Aggregates transfer recommendations (in, out, or differentials)
 */
function aggregateTransfers(
  data: AdviceWithSource[],
  type: "transfersIn" | "transfersOut" | "differentials"
): AggregatedPlayer[] {
  const playerMap = new Map<
    string,
    {
      name: string;
      team: string;
      position: "GKP" | "DEF" | "MID" | "FWD";
      price?: number;
      reasons: string[];
      sources: Set<string>;
      count: number;
    }
  >();

  for (const { advice, sourceName } of data) {
    const transfers = advice[type];
    if (!transfers || !Array.isArray(transfers)) continue;

    for (const transfer of transfers as TransferAdvice[]) {
      // 1. Get Canonical Name
      const canonicalName = getCanonicalName(transfer.playerName);

      // 2. Find existing key
      let key = findExistingKey(canonicalName, playerMap.keys());
      if (!key) {
        key = canonicalName;
      }

      const existing = playerMap.get(key);

      if (existing) {
        existing.count++;
        existing.reasons.push(transfer.reason);
        existing.sources.add(sourceName);

        // Update display name if longer/better
        if (transfer.playerName.length > existing.name.length) {
          existing.name = transfer.playerName;
        }

        // Keep the first price we see or update if missing
        if (!existing.price && transfer.price) {
          existing.price = transfer.price;
        }
      } else {
        playerMap.set(key, {
          name: transfer.playerName,
          team: transfer.team,
          position: transfer.position as "GKP" | "DEF" | "MID" | "FWD",
          price: transfer.price,
          reasons: [transfer.reason],
          sources: new Set([sourceName]),
          count: 1,
        });
      }
    }
  }

  const totalSources = data.length;

  return Array.from(playerMap.values())
    .map((p) => ({
      name: p.name,
      team: p.team,
      position: p.position,
      price: p.price,
      mentionCount: p.count,
      totalSources,
      consensusScore: calculateConsensusScore(p.sources.size, totalSources),
      reasons: p.reasons,
      sources: Array.from(p.sources),
    }))
    .sort((a, b) => b.consensusScore - a.consensusScore);
}

/**
 * Aggregates chip strategy recommendations
 */
function aggregateChips(data: AdviceWithSource[]): AggregatedChip[] {
  const chipMap = new Map<
    string,
    {
      chip: "wildcard" | "free_hit" | "bench_boost" | "triple_captain";
      recommendations: string[];
      timings: string[];
      sources: Set<string>;
    }
  >();

  for (const { advice, sourceName } of data) {
    if (!advice.chipStrategy || typeof advice.chipStrategy !== "object") continue;

    const chip = advice.chipStrategy as ChipStrategy;
    if (!chip.chip) continue;

    const existing = chipMap.get(chip.chip);

    if (existing) {
      existing.recommendations.push(chip.recommendation);
      if (chip.timing) existing.timings.push(chip.timing);
      existing.sources.add(sourceName);
    } else {
      chipMap.set(chip.chip, {
        chip: chip.chip,
        recommendations: [chip.recommendation],
        timings: chip.timing ? [chip.timing] : [],
        sources: new Set([sourceName]),
      });
    }
  }

  const totalSources = data.length;

  return Array.from(chipMap.values())
    .map((c) => ({
      chip: c.chip,
      mentionCount: c.sources.size,
      totalSources,
      consensusScore: calculateConsensusScore(c.sources.size, totalSources),
      recommendations: c.recommendations,
      timings: c.timings,
    }))
    .sort((a, b) => b.consensusScore - a.consensusScore);
}

/**
 * Aggregates general strategy notes
 */
function aggregateNotes(
  data: AdviceWithSource[]
): { content: string; source: string }[] {
  const notes: { content: string; source: string }[] = [];

  for (const { advice, sourceName } of data) {
    if (advice.generalNotes && typeof advice.generalNotes === "string") {
      notes.push({
        content: advice.generalNotes,
        source: sourceName,
      });
    }
  }

  return notes;
}

/**
 * Main aggregation function - combines all advice from multiple sources
 * into a single consensus view
 */
export function aggregateAdvice(
  adviceData: AdviceWithSource[]
): AggregatedAdvice {
  if (adviceData.length === 0) {
    return {
      gameweek: null,
      totalVideosAnalyzed: 0,
      captainPicks: [],
      transfersIn: [],
      transfersOut: [],
      differentials: [],
      chipRecommendations: [],
      generalNotes: [],
    };
  }

  // Determine gameweek (use most common or latest)
  const gameweeks = adviceData
    .map((d) => d.advice.gameweek)
    .filter((gw): gw is number => gw !== null);

  const gameweek = gameweeks.length > 0 ? Math.max(...gameweeks) : null;

  return {
    gameweek,
    totalVideosAnalyzed: adviceData.length,
    captainPicks: aggregateCaptains(adviceData),
    transfersIn: aggregateTransfers(adviceData, "transfersIn"),
    transfersOut: aggregateTransfers(adviceData, "transfersOut"),
    differentials: aggregateTransfers(adviceData, "differentials"),
    chipRecommendations: aggregateChips(adviceData),
    generalNotes: aggregateNotes(adviceData),
  };
}

/**
 * Filters aggregated results to only show high-consensus items
 */
export function filterByConsensus(
  aggregated: AggregatedAdvice,
  minConsensus: number = 20
): AggregatedAdvice {
  return {
    ...aggregated,
    captainPicks: aggregated.captainPicks.filter(
      (p) => p.consensusScore >= minConsensus
    ),
    transfersIn: aggregated.transfersIn.filter(
      (p) => p.consensusScore >= minConsensus
    ),
    transfersOut: aggregated.transfersOut.filter(
      (p) => p.consensusScore >= minConsensus
    ),
    differentials: aggregated.differentials.filter(
      (p) => p.consensusScore >= minConsensus
    ),
    chipRecommendations: aggregated.chipRecommendations.filter(
      (c) => c.consensusScore >= minConsensus
    ),
  };
}
