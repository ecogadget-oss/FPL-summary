# FPL Summary App - Tech Stack & Rules

## Tech Stack
- **Framework**: Next.js 16 (Turbopack)
- **Database**: PostgreSQL (via Neon/Supabase)
- **ORM**: Drizzle ORM
- **UI**: Tailwind CSS + Shadcn/UI (Zinc/Neutral theme)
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
- **Styles**: Use `cn()` for class merging. Dark mode first.
- **Error Handling**: 
  - Inngest functions must handle retries gracefully (Idempotency).
  - UI should show empty states if no analysis exists for a Gameweek.

## Operational Notes
- **Rate Limits**: 
  - Google Gemini: Configured for Paid Tier (50 req/min). 
  - Fallback logic exists for free tier (1 req/min) if needed.
- **Retries**: 
  - `retry-all.ts` script available in `scripts/` to backfill missing analyses.
  - Inngest automatically retries failed jobs up to 2 times.
