"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { addChannel } from "@/lib/actions/channels";
import { Plus, Loader2 } from "lucide-react";

export function AddChannelForm() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(formData: FormData) {
    setIsPending(true);
    setError(null);
    setSuccess(false);

    const result = await addChannel(formData);

    if (result.success) {
      setSuccess(true);
      // Reset form
      const form = document.getElementById("add-channel-form") as HTMLFormElement;
      form?.reset();
      setTimeout(() => setSuccess(false), 3000);
    } else {
      setError(result.error ?? "An error occurred");
    }

    setIsPending(false);
  }

  return (
    <Card className="border-zinc-200 dark:border-zinc-800">
      <CardHeader>
        <CardTitle className="text-lg">Add New Channel</CardTitle>
      </CardHeader>
      <CardContent>
        <form id="add-channel-form" action={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor="name"
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Channel Name
              </label>
              <Input
                id="name"
                name="name"
                placeholder="e.g., Let's Talk FPL"
                required
                className="dark:bg-zinc-900"
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor="youtubeChannelId"
                className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                YouTube Channel ID
              </label>
              <Input
                id="youtubeChannelId"
                name="youtubeChannelId"
                placeholder="e.g., UCxxxxxxxxx"
                required
                className="dark:bg-zinc-900"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label
              htmlFor="url"
              className="text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Channel URL
            </label>
            <Input
              id="url"
              name="url"
              type="url"
              placeholder="https://youtube.com/@channelname"
              required
              className="dark:bg-zinc-900"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          )}
          {success && (
            <p className="text-sm text-green-600 dark:text-green-400">
              Channel added successfully!
            </p>
          )}

          <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Add Channel
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
