"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteChannel, toggleChannelActive } from "@/lib/actions/channels";
import type { Channel } from "@/lib/db/schema";
import { Trash2, ExternalLink, Loader2 } from "lucide-react";

interface ChannelListProps {
  channels: Channel[];
}

export function ChannelList({ channels }: ChannelListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  async function handleDelete(channelId: string) {
    setDeletingId(channelId);
    await deleteChannel(channelId);
    setDeletingId(null);
  }

  async function handleToggle(channelId: string, currentActive: boolean) {
    setTogglingId(channelId);
    await toggleChannelActive(channelId, !currentActive);
    setTogglingId(null);
  }

  if (channels.length === 0) {
    return (
      <Card className="border-zinc-200 dark:border-zinc-800">
        <CardContent className="py-12 text-center">
          <p className="text-zinc-500 dark:text-zinc-400">
            No channels added yet. Add your first channel above.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-zinc-200 dark:border-zinc-800">
      <CardHeader>
        <CardTitle className="text-lg">
          Channels ({channels.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Channel ID</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {channels.map((channel) => (
              <TableRow key={channel.id}>
                <TableCell className="font-medium">
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    {channel.name}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </TableCell>
                <TableCell className="font-mono text-sm text-zinc-500">
                  {channel.youtubeChannelId}
                </TableCell>
                <TableCell>
                  <button
                    onClick={() => handleToggle(channel.id, channel.active)}
                    disabled={togglingId === channel.id}
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                      channel.active
                        ? "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}
                  >
                    {togglingId === channel.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : channel.active ? (
                      "Active"
                    ) : (
                      "Inactive"
                    )}
                  </button>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(channel.id)}
                    disabled={deletingId === channel.id}
                    className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950"
                  >
                    {deletingId === channel.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
