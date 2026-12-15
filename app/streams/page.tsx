"use client";
import { useEffect, useState } from "react";

type Platform = "twitch" | "youtube" | "tiktok";

type Stream = {
  platform: Platform;
  channel: string; // Twitch/Kick-ник, ID видео YouTube или @ник/ID видео TikTok
  title: string;
};

const STREAMS: Stream[] = [
  { platform: "twitch", channel: "aterrateam", title: "Aterra Team — Twitch" },
  { platform: "youtube", channel: "dQw4w9WgXcQ", title: "Aterra Live — YouTube" },
  { platform: "tiktok", channel: "@aterrateam", title: "Aterra Team — TikTok" },
];

function buildEmbedUrl(stream: Stream, hostname: string) {
  if (stream.platform === "twitch") {
    return `https://player.twitch.tv/?channel=${stream.channel}&parent=${hostname}&autoplay=false`;
  }
  if (stream.platform === "youtube") {
    return `https://www.youtube.com/embed/${stream.channel}?autoplay=0&rel=0`;
  }
  // TikTok:
  // - если channel начинается с @ → профиль (заодно покажет live, если стример в эфире)
  // - если это числовой ID видео → embed-плеер конкретного ролика
  if (stream.channel.startsWith("@")) {
    return `https://www.tiktok.com/embed/${@aterrateam}`;
  }
  if (/^\d+$/.test(stream.channel)) {
    return `https://www.tiktok.com/embed/v2/${@tiktokmictian}`;
  }
  return `https://www.tiktok.com/embed/@${stream.channel}`;
}

export default function Streams() {
  const [hostname, setHostname] = useState("aterra-space.vercel.app");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      await Promise.resolve(); // уводим setState из синхронного тела эффекта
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