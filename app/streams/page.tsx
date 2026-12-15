"use client";
import { useEffect, useState } from "react";

type Platform = "twitch" | "tiktok" | "youtube";

type Stream = {
  platform: Platform;
  channel: string; // Twitch-ник, @ник TikTok, @handle или UC...ID YouTube
  title: string;
};

const STREAMS: Stream[] = [
  { platform: "twitch", channel: "aterrateam", title: "Aterra Team — Twitch" },
  { platform: "tiktok", channel: "@aterrateam", title: "Aterra Team — TikTok" },
  { platform: "youtube", channel: "@AterraTeam_pubg", title: "Aterra Team — YouTube" },
];

function buildEmbedUrl(stream: Stream, hostname: string): string {
  if (stream.platform === "twitch") {
    return `https://player.twitch.tv/?channel=${stream.channel}&parent=${hostname}&autoplay=false`;
  }

  if (stream.platform === "tiktok") {
    if (stream.channel.startsWith("@")) {
      return `https://www.tiktok.com/embed/${stream.channel}`;
    }
    if (/^\d+$/.test(stream.channel)) {
      return `https://www.tiktok.com/embed/v2/${stream.channel}`;
    }
    return `https://www.tiktok.com/embed/@${stream.channel}`;
  }

  // YouTube: если это UC...ID — встраиваем live_stream,
  // если @handle — пробуем live_stream с handle (может не сработать без UC-ID)
  if (stream.platform === "youtube") {
    const id = stream.channel.startsWith("@")
      ? stream.channel.replace("@", "")
      : stream.channel;
    return `https://www.youtube.com/embed/live_stream?channel=${id}&autoplay=0`;
  }

  return "";
}

export default function Streams() {
  const [hostname, setHostname] = useState("aterra-space.vercel.app");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setHostname(window.location.hostname);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto p-8 py-16">
      <h1 className="text-4xl font-bold text-white text-center mb-2">Стримы</h1>
      <p className="text-center text-zinc-400 mb-10">
        Прямые эфиры наших игроков и турниров
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {STREAMS.map((s) => (
          <div
            key={`${s.platform}-${s.channel}`}
            className="bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 shadow-xl"
          >
            <div className="aspect-video bg-black">
              <iframe
                src={buildEmbedUrl(s, hostname)}
                title={s.title}
                className="w-full h-full"
                allowFullScreen
                loading="lazy"
                allow="autoplay; fullscreen; picture-in-picture"
              />
            </div>
            <div className="p-4 flex justify-between items-center">
              <div>
                <h2 className="text-white font-bold">{s.title}</h2>
                <p className="text-zinc-500 text-sm uppercase">{s.platform}</p>
              </div>
              <a
                href={
                  s.platform === "youtube"
                    ? `https://www.youtube.com/${s.channel}/live`
                    : s.platform === "twitch"
                    ? `https://www.twitch.tv/${s.channel}`
                    : `https://www.tiktok.com/${s.channel}`
                }
                target="_blank"
                rel="noreferrer"
                className="text-blue-400 hover:text-blue-300 text-sm underline"
              >
                Открыть
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}