import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { FPL_ANALYSIS_SYSTEM_PROMPT, FPL_ANALYSIS_USER_PROMPT } from "./prompts";
import type {
  CaptainPick,
  TransferAdvice,
  ChipStrategy,
} from "@/lib/db/schema";

// Zod schema for structured output validation
const CaptainPickSchema = z.object({
  playerName: z.string().describe("Full name of the player"),
  team: z.string().describe("Premier League team name"),
  reason: z.string().describe("Why this player is recommended as captain"),
  priority: z.number().min(1).max(5).describe("Priority ranking (1 = top pick)"),
});

const TransferAdviceSchema = z.object({
  playerName: z.string().describe("Full name of the player"),
  team: z.string().describe("Premier League team name"),
  position: z.enum(["GKP", "DEF", "MID", "FWD"]).describe("Playing position"),
  price: z.number().optional().describe("Player price in millions if mentioned"),
  reason: z.string().describe("Why this transfer is recommended"),
  priority: z.enum(["high", "medium", "low"]).describe("Priority level"),
  signal: z.enum(["buy", "hold", "sell"]).optional().describe("Classification of the advice"),
});

const ChipStrategySchema = z.object({
  chip: z
    .enum(["wildcard", "free_hit", "bench_boost", "triple_captain"])
    .optional()
    .describe("Which chip is being discussed"),
  recommendation: z.string().describe("The advice about chip usage"),
  timing: z.string().optional().describe("When to use the chip if mentioned"),
});

const RiskFlagSchema = z.object({
  player: z.string().describe("Name of the player at risk"),
  type: z.enum(["rotation", "minutes", "injury", "fixture", "other"]).describe("Type of risk"),
  detail: z.string().describe("Details about the risk (e.g. 'doubtful with hamstring')"),
});

const TeamTargetSchema = z.object({
  team: z.string().describe("Team name"),
  sentiment: z.enum(["target", "avoid"]).describe("Whether to target or avoid players from this team"),
  reason: z.string().describe("Reasoning (e.g. 'good fixtures', 'defensive crisis')"),
});

const StrategyThemeSchema = z.object({
  theme: z.string().describe("The strategy theme (e.g. 'Save Transfer', 'Attack DGW')"),
  sentiment: z.enum(["positive", "neutral", "negative"]).describe("Sentiment towards this strategy"),
  count: z.number().default(1).describe("Implicit count"),
});

const FPLAnalysisSchema = z.object({
  gameweek: z
    .number()
    .optional()
    .describe("The gameweek being discussed, if mentioned"),
  captainPicks: z
    .array(CaptainPickSchema)
    .describe("Recommended captain choices in priority order"),
  transfersIn: z
    .array(TransferAdviceSchema)
    .describe("Players recommended to buy"),
  transfersOut: z
    .array(TransferAdviceSchema)
    .describe("Players recommended to sell"),
  differentials: z
    .array(TransferAdviceSchema)
    .describe("Low-ownership differential picks"),
  chipStrategy: ChipStrategySchema.optional().describe(
    "Chip usage recommendations"
  ),
  generalNotes: z
    .string()
    .optional()
    .describe("Other relevant FPL advice or context"),
  riskFlags: z
    .array(RiskFlagSchema)
    .optional()
    .describe("Warnings about risky players"),
  teamTargets: z
    .array(TeamTargetSchema)
    .optional()
    .describe("Teams to explicitly target or avoid"),
  strategyThemes: z
    .array(StrategyThemeSchema)
    .optional()
    .describe("Meta-strategy themes discussed"),
});

export type FPLAnalysisResult = z.infer<typeof FPLAnalysisSchema>;

export interface AnalysisOutput {
  gameweek: number | null;
  captainPicks: CaptainPick[];
  transfersIn: TransferAdvice[];
  transfersOut: TransferAdvice[];
  differentials: TransferAdvice[];
  chipStrategy: ChipStrategy | null;
  generalNotes: string | null;
  riskFlags: { player: string; type: "rotation" | "minutes" | "injury" | "fixture" | "other"; detail: string }[];
  teamTargets: { team: string; sentiment: "target" | "avoid"; reason: string }[];
  strategyThemes: { theme: string; sentiment: "positive" | "neutral" | "negative"; count: number }[];
}

export class AnalysisError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AnalysisError";
  }
}

/**
 * Analyzes a video transcript and extracts FPL advice using AI
 * @param transcript - The video transcript text
 * @returns Structured FPL analysis
 */
export async function generateVideoAnalysis(
  transcript: string
): Promise<AnalysisOutput> {
  if (!transcript || transcript.trim().length < 50) {
    throw new AnalysisError("Transcript is too short for analysis");
  }

  // Truncate very long transcripts to stay within token limits
  const maxLength = 30000;
  const truncatedTranscript =
    transcript.length > maxLength
      ? transcript.slice(0, maxLength) + "... [truncated]"
      : transcript;

  try {
    const { object } = await generateObject({
      model: google("gemini-2.0-flash"),
      schema: FPLAnalysisSchema,
      system: FPL_ANALYSIS_SYSTEM_PROMPT,
      prompt: FPL_ANALYSIS_USER_PROMPT(truncatedTranscript),
    });

    return {
      gameweek: object.gameweek ?? null,
      captainPicks: object.captainPicks,
      transfersIn: object.transfersIn,
      transfersOut: object.transfersOut,
      differentials: object.differentials,
      chipStrategy: object.chipStrategy ?? null,
      generalNotes: object.generalNotes ?? null,
      riskFlags: object.riskFlags ?? [],
      teamTargets: object.teamTargets ?? [],
      strategyThemes: object.strategyThemes ?? [],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error during analysis";
    throw new AnalysisError(`Failed to analyze transcript: ${message}`);
  }
}
