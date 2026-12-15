"use client";
import { useEffect, useState } from "react";

type Platform = "twitch" | "tiktok";

type Stream = {
  platform: Platform;
  channel: string; // Twitch-ник, @ник или числовой ID видео TikTok
  title: string;
};

const STREAMS: Stream[] = [
  { platform: "twitch", channel: "aterrateam", title: "Aterra Team — Twitch" },
  { platform: "tiktok", channel: "@aterrateam", title: "Aterra Team — TikTok" },
];

function buildEmbedUrl(stream: Stream, hostname: string): string {
  if (stream.platform === "twitch") {
    return `https://player.twitch.tv/?channel=${stream.channel}&parent=${hostname}&autoplay=false`;
  }

  // TikTok:
  // - @ник → профиль (покажет live, если стример в эфире)
  // - числовой ID → embed конкретного видео
  if (stream.channel.startsWith("@")) {
    return `https://www.tiktok.com/embed/${stream.channel}`;
  }

  if (/^\d+$/.test(stream.channel)) {
    return `https://www.tiktok.com/embed/v2/${stream.channel}`;
  }

  return `https://www.tiktok.com/embed/@${stream.channel}`;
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
            <div className="p-4">
              <h2 className="text-white font-bold">{s.title}</h2>
              <p className="text-zinc-500 text-sm uppercase">{s.platform}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}