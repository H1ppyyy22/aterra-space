"use client";

import { useState } from "react";
import Link from "next/link";

type PlayerData = { name: string; id: string; tg: string; };

// Ссылки на каналы для отображения на сайте (ЗАМЕНИТЕ НА СВОИ, если нужно)
const SPONSOR_CHANNELS = [
  { name: "Канал Aterra Team", url: "https://t.me/AterraTeam_Pubg" },
  { name: "Канал Twitch Ablom", url: "https://t.me/ABLOM_PUBGYT" },
  { name: "UC bot", url: "https://t.me/atr_uc_bot" },
];

export default function AterraTour() {
  const [step, setStep] = useState(1);
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const [teamName, setTeamName] = useState("");
  const [manager, setManager] = useState("");
  const [captainTgId, setCaptainTgId] = useState(""); // Обязательное поле для проверки
  
  const [players, setPlayers] = useState<PlayerData[]>(Array(5).fill({ name: "", id: "", tg: "" }));

  const groups = [
    { id: "A", time: "18:00 МСК" }, { id: "B", time: "21:00 МСК" },
    { id: "C", time: "18:00 МСК" }, { id: "D", time: "21:00 МСК" },
  ];

  const handlePlayerChange = (index: number, field: keyof PlayerData, value: string) => {
    const newPlayers = [...players];
    newPlayers[index] = { ...newPlayers[index], [field]: value };
    setPlayers(newPlayers);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus("Проверка подписки и отправка...");

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamName, group, players, manager, telegramId: captainTgId }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatus("✅ Команда успешно зарегистрирована!");
        setTeamName(""); setPlayers(Array(5).fill({ name: "", id: "", tg: "" })); setManager(""); setCaptainTgId("");
      } else {
        // Показываем конкретную ошибку от сервера (например, "Вы не подписаны на...")
        setStatus(`❌ ${data.error || "Ошибка при регистрации."}`);
      }
    } catch {
      setStatus("❌ Ошибка сети.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <Link href="/tournaments" className="text-blue-400 hover:underline mb-6 inline-block">&larr; Назад к списку</Link>
      
      <div className="bg-zinc-900 p-8 rounded-xl border border-zinc-800 shadow-2xl">
        <h1 className="text-3xl font-bold text-white mb-2 text-center">ATERRA TOUR</h1>
        <p className="text-zinc-400 text-center mb-8">Регистрация участников</p>

        <div className="mb-8">
          <button type="button" onClick={() => setShowRules(!showRules)} className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 px-4 rounded-lg flex justify-between items-center">
            <span>📜 Регламент и правила</span>
            <span>{showRules ? "▲ Скрыть" : "▼ Показать"}</span>
          </button>
          {showRules && (
            <div className="mt-4 p-6 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap font-mono overflow-x-auto">
              {/* ВСТАВЬТЕ СЮДА ВАШ ТЕКСТ РЕГЛАМЕНТА */}
              {`Здесь ваш текст регламента...`}
            </div>
          )}
        </div>

        {step === 1 && (
          <div className="flex flex-col items-center">
            <h2 className="text-xl mb-6 text-white">Выберите группу:</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
              {groups.map((g) => (
                <button key={g.id} onClick={() => { setGroup(g.id); setStep(2); }} className="bg-zinc-800 hover:bg-blue-600 text-white py-4 px-6 rounded-xl flex flex-col items-center justify-center group">
                  <span className="font-bold text-xl mb-1">Группа {g.id}</span>
                  <span className="text-sm text-zinc-400 group-hover:text-blue-200">({g.time})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="flex justify-between items-center mb-2 bg-zinc-800 p-3 rounded-lg">
              <span className="text-blue-400 font-bold">Группа: {group}</span>
              <button type="button" onClick={() => setStep(1)} className="text-sm text-zinc-400 hover:text-white underline">Изменить</button>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Название команды</label>
              <input type="text" required value={teamName} onChange={(e) => setTeamName(e.target.value)} className="w-full px-4 py-2 border rounded-lg bg-zinc-800 border-zinc-700 text-white" placeholder="Например: No Mercy Required" />
            </div>

            {/* БЛОК ДЛЯ ВВОДА TELEGRAM ID */}
            <div className="bg-zinc-800/30 p-4 rounded-lg border border-zinc-700/50">
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Ваш числовой Telegram ID (Капитан) <span className="text-red-400">*</span>
              </label>
              <p className="text-xs text-zinc-400 mb-2">
                Узнать ID можно у бота <a href="https://t.me/userinfobot" target="_blank" className="text-blue-400 underline">@userinfobot</a>. Это обязательно для проверки подписки.
              </p>
              <input type="text" required value={captainTgId} onChange={(e) => setCaptainTgId(e.target.value)} className="w-full px-4 py-2 border rounded-lg bg-zinc-800 border-zinc-700 text-white" placeholder="Например: 123456789" />
            </div>

            {/* Блоки игроков */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {players.map((player, index) => (
                <div key={index} className="bg-zinc-800/50 p-4 rounded-lg border border-zinc-700/50">
                  <h3 className="text-blue-400 font-bold mb-3">Игрок {index + 1} {index === 0 && "(Капитан)"}</h3>
                  <div className="flex flex-col gap-2">
                    <input type="text" required={index < 3} value={player.name} onChange={(e) => handlePlayerChange(index, "name", e.target.value)} className="w-full px-3 py-1.5 text-sm border rounded bg-zinc-800 border-zinc-700 text-white" placeholder={`Ник в PUBG ${index >= 3 ? '(необязательно)' : ''}`} />
                    <input type="text" required={index < 3} value={player.id} onChange={(e) => handlePlayerChange(index, "id", e.target.value)} className="w-full px-3 py-1.5 text-sm border rounded bg-zinc-800 border-zinc-700 text-white" placeholder={`PUBG ID ${index >= 3 ? '(необязательно)' : ''}`} />
                    <input type="text" required={index < 3} value={player.tg} onChange={(e) => handlePlayerChange(index, "tg", e.target.value)} className="w-full px-3 py-1.5 text-sm border rounded bg-zinc-800 border-zinc-700 text-white" placeholder={`Telegram (@username) ${index >= 3 ? '(необязательно)' : ''}`} />
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Менеджер (необязательно)</label>
              <input type="text" value={manager} onChange={(e) => setManager(e.target.value)} className="w-full px-4 py-2 border rounded-lg bg-zinc-800 border-zinc-700 text-white" placeholder="Никнейм или Telegram" />
            </div>

            <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-800/50">
              <p className="text-sm text-zinc-300 mb-2">Перед отправкой убедитесь, что вы подписаны на:</p>
              <ul className="list-disc list-inside text-sm text-blue-400">
                {SPONSOR_CHANNELS.map((ch, i) => <li key={i}><a href={ch.url} target="_blank" className="hover:underline">{ch.name}</a></li>)}
              </ul>
            </div>

            <button type="submit" disabled={isSubmitting} className="mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg disabled:opacity-50">
              {isSubmitting ? "Проверка и отправка..." : "Зарегистрировать команду"}
            </button>
          </form>
        )}

        {status && <p className="mt-6 text-center font-bold text-lg text-zinc-200">{status}</p>}
      </div>
    </div>
  );
}