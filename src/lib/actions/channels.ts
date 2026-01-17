"use server";

import { db } from "@/lib/db";
import { channels } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const AddChannelSchema = z.object({
  url: z
    .string()
    .url("Please enter a valid URL")
    .refine(
      (url) =>
        url.includes("youtube.com/channel/") ||
        url.includes("youtube.com/@") ||
        url.includes("youtube.com/c/"),
      "Please enter a valid YouTube channel URL"
    ),
  name: z.string().min(1, "Channel name is required"),
  youtubeChannelId: z.string().min(1, "YouTube Channel ID is required"),
});

export interface ActionResult {
  success: boolean;
  error?: string;
}

export async function addChannel(formData: FormData): Promise<ActionResult> {
  try {
    const url = formData.get("url") as string;
    const name = formData.get("name") as string;
    const youtubeChannelId = formData.get("youtubeChannelId") as string;

    const validated = AddChannelSchema.safeParse({ url, name, youtubeChannelId });

    if (!validated.success) {
      return { success: false, error: validated.error.issues[0].message };
    }

    await db.insert(channels).values({
      url: validated.data.url,
      name: validated.data.name,
      youtubeChannelId: validated.data.youtubeChannelId,
      active: true,
    });

    revalidatePath("/admin/channels");
    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message.includes("unique")) {
      return { success: false, error: "This channel has already been added" };
    }
    return { success: false, error: "Failed to add channel" };
  }
}

export async function deleteChannel(channelId: string): Promise<ActionResult> {
  try {
    await db.delete(channels).where(eq(channels.id, channelId));
    revalidatePath("/admin/channels");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete channel" };
  }
}

export async function toggleChannelActive(
  channelId: string,
  active: boolean
): Promise<ActionResult> {
  try {
    await db
      .update(channels)
      .set({ active, updatedAt: new Date() })
      .where(eq(channels.id, channelId));
    revalidatePath("/admin/channels");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update channel" };
  }
}

export async function getChannels() {
  return db.select().from(channels).orderBy(channels.createdAt);
}
