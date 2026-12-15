"use client";

const sponsorsData = [
  {
    name: "Aterra Team",
    logo: "/sponsors/sponsor1.png",
    links: [
      { name: "Telegram", url: "https://t.me/AterraTeam_Pubg", type: "tg" },
      { name: "TikTok", url: "https://tiktok.com/@aterrateam", type: "tt" },
      { name: "Twitch", url: "https://twitch.tv/aterrateam", type: "tw" },
      { name: "YouTube", url: "https://www.youtube.com/@AterraTeam_pubg", type: "yt" },
    ],
  },
  {
    name: "Twitch Ablom",
    // logo: "/sponsors/sponsor2.png", // если картинки нет — покажется первая буква
    links: [
      { name: "Telegram", url: "https://t.me/ABLOM_PUBGYT", type: "tg" },
      { name: "Twitch", url: "https://twitch.tv/ablom", type: "tw" },
    ],
  },
  {
    name: "UC Bot Aterra",
    // logo: "/sponsors/sponsor3.png",
    links: [
      { name: "Telegram", url: "https://t.me/atr_uc_bot", type: "tg" },
    ],
  },
];

// Компонент для отрисовки иконок соцсетей
function SocialIcon({ type }: { type: string }) {
  if (type === "tg") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.832.942z" />
      </svg>
    );
  }
  if (type === "tt") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    );
  }
  if (type === "tw") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
      </svg>
    );
  }
  if (type === "yt") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    );
  }
  return null;
}

export default function Sponsors() {
  return (
    <div className="max-w-6xl mx-auto p-8 py-16">
      <h1 className="text-4xl font-bold mb-4 text-white text-center">Наши Спонсоры</h1>
      <p className="text-center text-zinc-400 mb-12 text-lg">
        Мы благодарим наших партнеров за поддержку киберспорта!
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {sponsorsData.map((sponsor, index) => (
          <div
            key={index}
            className="bg-zinc-900 rounded-xl border border-zinc-800 p-6 flex flex-col items-center shadow-xl hover:border-blue-500 transition-all duration-300 group"
          >
            {/* Блок логотипа */}
            <div className="w-40 h-40 relative mb-6 bg-zinc-800/50 rounded-full overflow-hidden flex items-center justify-center p-4 group-hover:scale-105 transition-transform duration-300 border border-zinc-700/50">
              {sponsor.logo ? (
                <img
                  src={sponsor.logo}
                  alt={sponsor.name}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "https://via.placeholder.com/150?text=Logo";
                  }}
                />
              ) : (
                <span className="text-5xl font-bold text-zinc-600 uppercase">
                  {sponsor.name.charAt(0)}
                </span>
              )}
            </div>

            {/* Название спонсора */}
            <h2 className="text-xl font-bold text-white mb-4 text-center">{sponsor.name}</h2>

            {/* Кнопки соцсетей */}
            <div className="flex gap-3 mt-auto flex-wrap justify-center">
              {sponsor.links.map((link, i) => (
                <a
                  key={i}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-zinc-800 hover:bg-blue-600 text-zinc-300 hover:text-white p-3 rounded-full transition-all duration-300 flex items-center justify-center shadow-md hover:shadow-blue-500/30"
                  title={link.name}
                >
                  <SocialIcon type={link.type} />
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}