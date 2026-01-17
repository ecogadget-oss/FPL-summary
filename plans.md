# Project Goal and Status
**Goal:** Build a "Latest Tech" FPL Video Analyzer Dashboard that automatically ingests YouTube videos, extracts granular FPL advice (Captaincy, Transfers, Strategy) using AI, and presents it in a premium, aggregated dashboard.
**Status:** Planning Complete. Ready for Initialization.

# Context
**Architecture:**
- **Frontend:** Next.js 14+ (App Router), React, Tailwind CSS, Shadcn/UI.
- **Backend:** Next.js Server Actions / API Routes.
- **Database:** Supabase (PostgreSQL) with Drizzle ORM.
- **Async/Background:** Inngest (Serverless Queue/Cron).
- **AI:** Vercel AI SDK + OpenAI/Anthropic (Structured Output).
- **External:** YouTube Data API v3, Youtube-Transcript (unofficial) or Whisper.

# Phased Tasks

## Phase 1: Project Initialization & Systems
- [x] **Initialize Next.js Project**
    - Action: Run `npx create-next-app@latest` with TypeScript, Tailwind, ESLint.
    - Validation: `npm run dev` loads the default Next.js page at localhost:3000.
- [x] **Setup Shadcn/UI**
    - Action: Initialize Shadcn (`npx shadcn-ui@latest init`) and add `button`, `card`, `table`, `input`.
    - Validation: A test button component renders with correct styles.
- [x] **Setup Database Connection**
    - Action: Create Supabase project, get env vars, set up `drizzle-orm` and `drizzle-kit`.
    - Validation: Running `npx drizzle-kit push` (even with empty schema) connects successfully.

## Phase 2: Data Modeling & Management
- [x] **Define Schema: Channels & Videos**
    - Action: Create Drizzle schema for `channels` (id, name, url, active) and `videos` (id, title, published_at, channel_id).
    - Validation: Run migration; tables key exist in Supabase dashboard.
- [x] **Define Schema: Analysis Results**
    - Action: Create schema for `analysis_runs` and `extracted_advice` (jsonb fields for structured data).
    - Validation: `extracted_advice` table exists with JSONB column.
- [x] **Implement Admin Channel Manager**
    - Action: Build page `/admin/channels` with a form to Add YouTube URL and a list to Delete them.
    - Validation: User can paste a URL, click "Add", and see it appear in the list (persisted to DB).

## Phase 3: The Ingestion Engine
- [x] **Util: YouTube API Client**
    - Action: Create `lib/youtube.ts` to fetch "latest videos" for a given Channel ID.
    - Validation: Unit test returns a list of recent video objects for a known channel.
- [x] **Util: Transcript Fetcher**
    - Action: Create `lib/transcript.ts` to fetch captions for a video ID.
    - Validation: Passing a valid video ID returns a string of text.
- [x] **Setup Inngest**
    - Action: Install Inngest, add API route `/api/inngest`.
    - Validation: Inngest Dev Server (`npx inngest-cli@latest dev`) shows the app is connected.
- [x] **Create Cron Job: Poll Videos**
    - Action: Create Inngest function `pollNewVideos` to run cron (e.g., every 6h), check channels, insert new videos to DB.
    - Validation: Trigger manually; new rows appear in `videos` table.

## Phase 4: Intelligence Layer (AI)
- [x] **Prompt Engineering**
    - Action: Create system prompt in `lib/ai/prompts.ts` defining the JSON schema (Captain, Buy, Sell, Strategy).
    - Validation: N/A (tested in next step).
- [x] **Implement Analysis Service**
    - Action: Create `generateVideoAnalysis(transcript)` function using Vercel AI SDK (`generateObject`).
    - Validation: Run script with sample text; output is valid JSON matching schema.
- [x] **Connect Pipeline**
    - Action: Create Inngest step `analyzeVideo` triggered by new video insertion.
    - Validation: "Poll Videos" job automatically triggers "Analyze", which writes JSON to DB.

## Phase 5: Design System & Components
- [x] **Component: PlayerCard**
    - Action: Create UI for a player recommendation (Photo, Name, Position, Team).
    - Validation: Component renders correctly in Storybook/Test page.
- [x] **Component: AdviceBadge**
    - Action: Visual badges for "Priority Buy" (Green), "Sell" (Red), "Differential" (Purple).
    - Validation: Visual check of different states.
- [x] **Component: ConsensusMeter**
    - Action: A progress bar or gauge showing agreement level (e.g., "3/5 Analysts").
    - Validation: Visual check.

## Phase 6: Core Dashboard Development
- [x] **View: Gameweek Header**
    - Action: Create top section showing "Gameweek X" and next deadline.
    - Validation: Renders static or dynamic GW data.
- [x] **View: Captaincy Section**
    - Action: Grid of top captain choices highlighted by the AI.
    - Validation: Displays data from `extracted_advice` table.
- [x] **View: Transfer Market**
    - Action: Split view for "Top Buys" and "Top Sells".
    - Validation: Correctly filters advice into columns.
- [x] **View: Strategy & Chips**
    - Action: Text area or distinct cards for general strategy notes.
    - Validation: Renders text content clearly.

## Phase 7: Aggregation Logic
- [x] **Algorithm: Consensus Calculator**
    - Action: Function to group advice by Player Name and count occurrences.
    - Validation: Unit test: Input [Video1: Buy Salah, Video2: Buy Salah] -> Output: {Salah: Score 2}.
- [x] **Integration: Aggregated Feed**
    - Action: Update Dashboard to show "Consensus" view instead of just raw video lists.
    - Validation: Dashboard shows "Most Recommended" players at the top.

## Phase 8: Verification & Polish
- [x] **Mobile Responsiveness**
    - Action: Verify and fix layout issues on mobile breakpoints.
    - Validation: Chrome DevTools Mobile View looks perfect.
- [x] **Dark Mode Polish**
    - Action: Ensure all text/bg colors contrast well in dark mode.
    - Validation: No visual bugs in dark mode.
