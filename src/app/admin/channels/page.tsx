import { getChannels } from "@/lib/actions/channels";
import { AddChannelForm } from "./add-channel-form";
import { ChannelList } from "./channel-list";

export default async function AdminChannelsPage() {
  const channelsList = await getChannels();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
            Channel Manager
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Add and manage YouTube channels for FPL analysis
          </p>
        </header>

        <div className="space-y-8">
          <AddChannelForm />
          <ChannelList channels={channelsList} />
        </div>
      </div>
    </div>
  );
}
