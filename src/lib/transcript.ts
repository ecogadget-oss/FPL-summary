import YouTubeTranscriptApi from "youtube-transcript-api-node";

export class TranscriptError extends Error {
  constructor(
    message: string,
    public videoId: string
  ) {
    super(message);
    this.name = "TranscriptError";
  }
}

export interface TranscriptSegment {
  text: string;
  offset: number;
  duration: number;
}

/**
 * Fetches the transcript/captions for a YouTube video
 * @param videoId - The YouTube video ID
 * @returns The full transcript as a single string
 */
export async function getTranscript(videoId: string): Promise<string> {
  try {
    const api = new YouTubeTranscriptApi();
    const transcript = await api.fetch(videoId, { languages: ["en"] });

    if (!transcript.snippets || transcript.snippets.length === 0) {
      throw new TranscriptError(
        "No transcript available for this video",
        videoId
      );
    }

    // Combine all transcript segments into a single string
    const fullTranscript = transcript.snippets
      .map((item) => item.text)
      .join(" ")
      // Clean up common transcript artifacts
      .replace(/\[Music\]/gi, "")
      .replace(/\[Applause\]/gi, "")
      .replace(/\s+/g, " ")
      .trim();

    return fullTranscript;
  } catch (error) {
    if (error instanceof TranscriptError) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : "Unknown error fetching transcript";

    throw new TranscriptError(
      `Failed to fetch transcript: ${message}`,
      videoId
    );
  }
}

/**
 * Fetches the transcript with timing information
 * @param videoId - The YouTube video ID
 * @returns Array of transcript segments with timing
 */
export async function getTranscriptWithTimings(
  videoId: string
): Promise<TranscriptSegment[]> {
  try {
    const api = new YouTubeTranscriptApi();
    const transcript = await api.fetch(videoId, { languages: ["en"] });

    if (!transcript.snippets || transcript.snippets.length === 0) {
      throw new TranscriptError(
        "No transcript available for this video",
        videoId
      );
    }

    return transcript.snippets.map((item) => ({
      text: item.text,
      offset: item.start,
      duration: item.duration,
    }));
  } catch (error) {
    if (error instanceof TranscriptError) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : "Unknown error fetching transcript";

    throw new TranscriptError(
      `Failed to fetch transcript: ${message}`,
      videoId
    );
  }
}

/**
 * Checks if a video has an available transcript
 * @param videoId - The YouTube video ID
 */
export async function hasTranscript(videoId: string): Promise<boolean> {
  try {
    const api = new YouTubeTranscriptApi();
    const transcript = await api.fetch(videoId);
    return transcript.snippets && transcript.snippets.length > 0;
  } catch {
    return false;
  }
}
