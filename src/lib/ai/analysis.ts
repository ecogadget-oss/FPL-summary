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
});

const ChipStrategySchema = z.object({
  chip: z
    .enum(["wildcard", "free_hit", "bench_boost", "triple_captain"])
    .optional()
    .describe("Which chip is being discussed"),
  recommendation: z.string().describe("The advice about chip usage"),
  timing: z.string().optional().describe("When to use the chip if mentioned"),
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
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error during analysis";
    throw new AnalysisError(`Failed to analyze transcript: ${message}`);
  }
}
