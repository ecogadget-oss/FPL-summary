
import type {
  CaptainPick,
  TransferAdvice,
  ChipStrategy,
  ExtractedAdvice,
  RiskFlag,
  TeamTarget,
  StrategyTheme,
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

  // Check strict override first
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

    // Containment logic
    const targetIsDatSet = targetWords.every(w => existingKey.includes(w) || existingWords.some(ew => get(w, ew) <= 1));
    if (targetIsDatSet && existingKey.length >= targetCanonical.length) return existingKey;

    const existingIsSubset = existingWords.every(w => targetCanonical.includes(w) || targetWords.some(tw => get(w, tw) <= 1));
    if (existingIsSubset) return existingKey;

    // Fuzzy Match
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
  netSignal: number; // +1 for buy, -1 for sell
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

// New Analytics Structures
export interface AggregatedRisk {
  player: string;
  type: "rotation" | "minutes" | "injury" | "fixture" | "other";
  details: string[];
  count: number;
  severity: "high" | "medium";
}

export interface AggregatedTeamTarget {
  team: string;
  sentimentScore: number; // + for target, - for avoid
  mentions: number;
  reasons: string[];
}

export interface AggregatedStrategy {
  theme: string;
  sentimentScore: number;
  mentions: number;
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

  // New Analytics
  risks: AggregatedRisk[];
  teamTargets: AggregatedTeamTarget[];
  strategies: AggregatedStrategy[];
}

interface AdviceWithSource {
  advice: ExtractedAdvice;
  sourceName: string;
}

function calculateConsensusScore(mentions: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((mentions / total) * 100);
}

function aggregateCaptains(data: AdviceWithSource[]): AggregatedCaptain[] {
  const playerMap = new Map<string, any>();

  for (const { advice, sourceName } of data) {
    if (!advice.captainPicks || !Array.isArray(advice.captainPicks)) continue;

    for (const pick of advice.captainPicks as CaptainPick[]) {
      const canonicalName = getCanonicalName(pick.playerName);
      let key = findExistingKey(canonicalName, playerMap.keys());
      if (!key) key = canonicalName;

      const existing = playerMap.get(key);

      if (existing) {
        existing.count++;
        existing.reasons.push(pick.reason);
        existing.sources.add(sourceName);
        existing.totalPriority += pick.priority;
        if (pick.playerName.length > existing.name.length) existing.name = pick.playerName;
      } else {
        playerMap.set(key, {
          name: pick.playerName,
          team: pick.team,
          reasons: [pick.reason],
          sources: new Set([sourceName]),
          totalPriority: pick.priority,
          count: 1,
          netSignal: 0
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
      sources: Array.from(p.sources) as string[],
      averagePriority: p.totalPriority / p.count,
      netSignal: 0,
    }))
    .sort((a, b) => {
      // Sort by consensus score first, then by average priority
      if (b.consensusScore !== a.consensusScore) {
        return b.consensusScore - a.consensusScore;
      }
      return a.averagePriority - b.averagePriority;
    });
}

function aggregateTransfers(
  data: AdviceWithSource[],
  type: "transfersIn" | "transfersOut" | "differentials"
): AggregatedPlayer[] {
  const playerMap = new Map<string, any>();

  for (const { advice, sourceName } of data) {
    const transfers = advice[type];
    if (!transfers || !Array.isArray(transfers)) continue;

    for (const transfer of transfers as TransferAdvice[]) {
      const canonicalName = getCanonicalName(transfer.playerName);
      let key = findExistingKey(canonicalName, playerMap.keys());
      if (!key) key = canonicalName;

      const existing = playerMap.get(key);

      // Calculate signal adjustment
      let signalDelta = 0;
      if (type === "transfersIn" || type === "differentials") signalDelta = 1;
      if (type === "transfersOut") signalDelta = -1;

      if (transfer.signal === "buy") signalDelta = 1;
      if (transfer.signal === "sell") signalDelta = -1;
      if (transfer.signal === "hold") signalDelta = 0;

      if (existing) {
        existing.count++;
        existing.reasons.push(transfer.reason);
        existing.sources.add(sourceName);
        existing.netSignal += signalDelta;

        if (transfer.playerName.length > existing.name.length) existing.name = transfer.playerName;
        if (!existing.price && transfer.price) existing.price = transfer.price;
      } else {
        playerMap.set(key, {
          name: transfer.playerName,
          team: transfer.team,
          position: transfer.position as "GKP" | "DEF" | "MID" | "FWD",
          price: transfer.price,
          reasons: [transfer.reason],
          sources: new Set([sourceName]),
          count: 1,
          netSignal: signalDelta,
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
      sources: Array.from(p.sources) as string[],
      netSignal: p.netSignal,
    }))
    .sort((a, b) => b.consensusScore - a.consensusScore);
}

function aggregateChips(data: AdviceWithSource[]): AggregatedChip[] {
  const chipMap = new Map<string, any>();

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

function aggregateNotes(data: AdviceWithSource[]): { content: string; source: string }[] {
  const notes: { content: string; source: string }[] = [];
  for (const { advice, sourceName } of data) {
    if (advice.generalNotes && typeof advice.generalNotes === "string") {
      notes.push({ content: advice.generalNotes, source: sourceName });
    }
  }
  return notes;
}

// --- New Aggregators ---

function aggregateRisks(data: AdviceWithSource[]): AggregatedRisk[] {
  const riskMap = new Map<string, any>();

  for (const { advice } of data) {
    if (!advice.riskFlags || !Array.isArray(advice.riskFlags)) continue;

    for (const risk of advice.riskFlags as RiskFlag[]) {
      const canonicalName = getCanonicalName(risk.player);
      let key = findExistingKey(canonicalName, riskMap.keys());
      if (!key) key = canonicalName;

      const existing = riskMap.get(key);
      if (existing) {
        existing.count++;
        existing.details.push(risk.detail);
        if (risk.type === "injury" || risk.type === "minutes") existing.highSevrityCount++;
      } else {
        riskMap.set(key, {
          player: risk.player,
          type: risk.type,
          details: [risk.detail],
          count: 1,
          highSevrityCount: (risk.type === "injury" || risk.type === "minutes") ? 1 : 0
        });
      }
    }
  }

  return Array.from(riskMap.values()).map(r => ({
    player: r.player,
    type: r.type,
    details: r.details,
    count: r.count,
    severity: (r.highSevrityCount > 1 || r.type === "injury" ? "high" : "medium") as "high" | "medium"
  })).sort((a, b) => b.count - a.count);
}

function aggregateTeams(data: AdviceWithSource[]): AggregatedTeamTarget[] {
  const teamMap = new Map<string, any>();

  for (const { advice } of data) {
    if (!advice.teamTargets || !Array.isArray(advice.teamTargets)) continue;

    for (const target of advice.teamTargets as TeamTarget[]) {
      const existing = teamMap.get(target.team);
      const score = target.sentiment === "target" ? 1 : -1;

      if (existing) {
        existing.mentions++;
        existing.sentimentScore += score;
        existing.reasons.push(target.reason);
      } else {
        teamMap.set(target.team, {
          team: target.team,
          sentimentScore: score,
          mentions: 1,
          reasons: [target.reason]
        });
      }
    }
  }

  return Array.from(teamMap.values())
    .sort((a, b) => Math.abs(b.sentimentScore) - Math.abs(a.sentimentScore));
}

function aggregateStrategies(data: AdviceWithSource[]): AggregatedStrategy[] {
  const strategyMap = new Map<string, any>();

  for (const { advice } of data) {
    if (!advice.strategyThemes || !Array.isArray(advice.strategyThemes)) continue;

    for (const strat of advice.strategyThemes as StrategyTheme[]) {
      // Simple normalization for strategy themes could be added here
      const key = strat.theme.toLowerCase();
      const existing = strategyMap.get(key);
      const score = strat.sentiment === "positive" ? 1 : strat.sentiment === "negative" ? -1 : 0;

      if (existing) {
        existing.mentions++;
        existing.sentimentScore += score;
      } else {
        strategyMap.set(key, {
          theme: strat.theme,
          sentimentScore: score,
          mentions: 1
        });
      }
    }
  }

  return Array.from(strategyMap.values()).sort((a, b) => b.mentions - a.mentions);
}

export function aggregateAdvice(adviceData: AdviceWithSource[]): AggregatedAdvice {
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
      risks: [],
      teamTargets: [],
      strategies: [],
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

    // New
    risks: aggregateRisks(adviceData),
    teamTargets: aggregateTeams(adviceData),
    strategies: aggregateStrategies(adviceData),
  };
}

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
