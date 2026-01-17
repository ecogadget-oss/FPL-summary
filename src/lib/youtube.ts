import { z } from "zod";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

const YouTubeVideoSchema = z.object({
  id: z.object({
    videoId: z.string(),
  }),
  snippet: z.object({
    title: z.string(),
    publishedAt: z.string(),
    channelId: z.string(),
    channelTitle: z.string(),
    thumbnails: z.object({
      high: z.object({
        url: z.string(),
      }).optional(),
      medium: z.object({
        url: z.string(),
      }).optional(),
      default: z.object({
        url: z.string(),
      }),
    }),
  }),
});

const YouTubeSearchResponseSchema = z.object({
  items: z.array(YouTubeVideoSchema),
  nextPageToken: z.string().optional(),
});

export interface YouTubeVideo {
  videoId: string;
  title: string;
  publishedAt: Date;
  channelId: string;
  channelTitle: string;
  thumbnailUrl: string;
}

export class YouTubeAPIError extends Error {
  constructor(
    message: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = "YouTubeAPIError";
  }
}

function getApiKey(): string {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new YouTubeAPIError("YOUTUBE_API_KEY environment variable is not set");
  }
  return apiKey;
}

/**
 * Fetches the latest videos from a YouTube channel
 * @param channelId - The YouTube channel ID
 * @param maxResults - Maximum number of videos to fetch (default: 10, max: 50)
 * @param publishedAfter - Only fetch videos published after this date
 */
export async function getLatestVideos(
  channelId: string,
  maxResults: number = 10,
  publishedAfter?: Date
): Promise<YouTubeVideo[]> {
  const apiKey = getApiKey();

  const params = new URLSearchParams({
    part: "snippet",
    channelId,
    maxResults: Math.min(maxResults, 50).toString(),
    order: "date",
    type: "video",
    key: apiKey,
  });

  if (publishedAfter) {
    params.set("publishedAfter", publishedAfter.toISOString());
  }

  const response = await fetch(`${YOUTUBE_API_BASE}/search?${params}`);

  if (!response.ok) {
    const errorText = await response.text();
    throw new YouTubeAPIError(
      `YouTube API error: ${response.status} - ${errorText}`,
      response.status
    );
  }

  const data = await response.json();
  const parsed = YouTubeSearchResponseSchema.safeParse(data);

  if (!parsed.success) {
    throw new YouTubeAPIError(`Invalid YouTube API response: ${parsed.error.message}`);
  }

  return parsed.data.items.map((item) => ({
    videoId: item.id.videoId,
    title: item.snippet.title,
    publishedAt: new Date(item.snippet.publishedAt),
    channelId: item.snippet.channelId,
    channelTitle: item.snippet.channelTitle,
    thumbnailUrl:
      item.snippet.thumbnails.high?.url ??
      item.snippet.thumbnails.medium?.url ??
      item.snippet.thumbnails.default.url,
  }));
}

/**
 * Extracts a channel ID from various YouTube URL formats
 * @param url - YouTube channel URL
 */
export function extractChannelId(url: string): string | null {
  // Handle /channel/UC... format
  const channelMatch = url.match(/youtube\.com\/channel\/([a-zA-Z0-9_-]+)/);
  if (channelMatch) {
    return channelMatch[1];
  }

  // Note: /@handle and /c/customname require an additional API call
  // to resolve to channel ID - returning null for these
  return null;
}

/**
 * Resolves a YouTube handle (@username) to a channel ID
 * @param handle - The YouTube handle (with or without @)
 */
export async function resolveHandleToChannelId(
  handle: string
): Promise<string | null> {
  const apiKey = getApiKey();
  const cleanHandle = handle.startsWith("@") ? handle.slice(1) : handle;

  const params = new URLSearchParams({
    part: "id",
    forHandle: cleanHandle,
    key: apiKey,
  });

  const response = await fetch(`${YOUTUBE_API_BASE}/channels?${params}`);

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  return data.items?.[0]?.id ?? null;
}
