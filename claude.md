# FPL Summary App - Tech Stack & Rules

## Tech Stack
- **Framework**: Next.js 16 (Turbopack)
- **Database**: PostgreSQL (via Neon/Supabase)
- **ORM**: Drizzle ORM
- **UI**: Tailwind CSS + Shadcn/UI (Slate/White editorial theme)
- **AI**: Google Gemini 2.0 Flash (via Vercel AI SDK)
- **Background Jobs**: Inngest (for reliable polling & analysis)
- **External APIs**:
  - YouTube Data API (Video Lists)
  - YouTube Transcript API (Scraping)
  - FPL Official API (Gameweek Deadlines)

## Architecture

### Data Ingestion Pipeline
1. **Periodic Poll**: Inngest runs `poll-new-videos` every 6 hours (or manual admin trigger).
2. **Scraping**: Fetches latest videos from tracked channels. Extracts captions using `youtube-transcript-api-node`.
3. **AI Analysis**: `gemini-2.0-flash` analyzes the transcript.
   - **Context Extraction**: Identifies the *relevant Gameweek* (e.g., GW22).
   - **Structured Output**: Extracts Captain Picks, Transfers, Chips.
4. **Storage**: Saves structured JSON advice to `extracted_advice` table with `gameweek` column.

### Frontend Logic
- **Gameweek Aware**: 
  - Fetches `bootstrap-static` from FPL API to identify Current/Next Gameweek.
  - Defaults dashboard to the *Next* Gameweek (Planning Mode).
  - URL Parameter `/?gw=XX` overrides the view.
- **Aggregation**:
  - Queries `extracted_advice` filtered by the target Gameweek.
  - Aggregates consensus (e.g., "Haaland Mentioned 5 times").

## Coding Rules
- **Formatting**: Use GitHub-style markdown.
- **Components**: Use functional React components with proper typing.
- **Database**: Always use Drizzle queries (`db.select()...`).
- **Styles**: Use `cn()` for class merging. Light theme with slate/white palette.
- **Error Handling**:
  - Inngest functions must handle retries gracefully (Idempotency).
  - UI should show empty states if no analysis exists for a Gameweek.

## Dashboard Components (v2.1)

### Core Components
- **HeroSection**: Gameweek info, deadline, consensus meter with colored background tint, GameweekNav integration.
- **CaptaincySection**: Top 3 captain picks with rank badges, consensus bars, smart badges (max 2), tooltips on reasons.
- **TransferHub**: Tabbed BUY/HOLD/SELL interface with expandable player cards.
- **RiskPanel**: Severity-encoded risk warnings (rose=high, amber=medium) with tooltips.
- **StrategyCards**: Equal-height cards with left border accent based on tone (emerald/amber/slate).
- **TeamsChart**: Sentiment-based team targeting with tooltips and "avoid" section.
- **TLDRFooter**: 5-bullet summary with copy-to-clipboard functionality.

### UI Components
- **Tooltip**: Hover-triggered tooltip with source footer and auto-positioning (`src/components/ui/tooltip.tsx`).
- **Skeleton**: Loading state components (`src/components/ui/skeleton.tsx`).
- **GameweekNav**: Prev/next buttons + dropdown for gameweek navigation (`src/components/dashboard/gameweek-nav.tsx`).

## Operational Notes
- **Rate Limits**: 
  - Google Gemini: Configured for Paid Tier (50 req/min). 
  - Fallback logic exists for free tier (1 req/min) if needed.
- **Retries**: 
  - `retry-all.ts` script available in `scripts/` to backfill missing analyses.
  - Inngest automatically retries failed jobs up to 2 times.
