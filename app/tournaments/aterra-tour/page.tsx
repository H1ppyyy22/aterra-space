"use client";

import { useState } from "react";
import Link from "next/link";

type PlayerData = { name: string; id: string; tg: string; };

const SPONSOR_CHANNELS = [
  { name: "Канал Aterra Team", url: "https://t.me/AterraTeam_Pubg" },
  //{ name: "Канал Twitch Ablom", url: "https://t.me/ABLOM_PUBGYT" },
  //{ name: "UC bot", url: "https://t.me/atr_uc_bot" },
];

export default function AterraTour() {
  const [step, setStep] = useState(1);
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const [teamName, setTeamName] = useState("");
  const [manager, setManager] = useState("");
  const [captainTgId, setCaptainTgId] = useState("");
  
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
              {`Регламент:

Участие на наших турнирах означает согласие со всеми правилами и их изменениями.
- Каждый капитан/менеджер обязан донести все пункты регламента до каждого участника наших практических игр.
- Правила которые не прописаны в регламенте, но их использует администрация, являются приоритетными и не подлежат оспариванию.
- Незнание правил регламента не освобождает вас от ответственности!

Система банов и предупреждений:
             
Команда, нарушившая правила, прописанные ниже - получает бан:
- Отказ от слота во время игровой сессии.
- Пропуск игровой сессии(2х и более карт).
- Подтверждение слота, неявка на сессию.
Команды нарушившие неоднократно выше прописанные правила автоматически получают бан.
Не соблюдение правил регламента - на усмотрение администрации.

Запрещено:
- Посадка в чужой слот (-5 pts).
- Подбор дефибриллятора (саморес) (-5 pts)
- Использование дефибриллятора (саморес) (аннулирование всех pts за карту)
- Использование спасательного шара( -10 pts)
- Использование ракетниц (-10 pts).
- Тимминг (умышленное объедение с другими игроками/командами)  (-15 pts)

Отстранение от игр организации навсегда!:

- Использование эмулятора, сторонего ПО(читы) 
- Использование ошибок игры(баг).
- Передача сторонним лицам данных от игрового лобби 
- Неуважительное отношение, оскорбления личностей/религий/наций. 
- Так же запрещена тема политики, любая провокация связана с этим 

Команда и игроки:
                
- Команда должна состоять не менее, чем из 3-х участников. 
- Обязательное наличие 2/3, 3/4 (на до финальной стадии) клан-тегов, финал - 4/4. 
- К турнирам допускаются аккаунты от 35 игрового уровня.
- На случай вылета наблюдателя, каждая команда обязана сделать и скинуть свои результаты (скрином) в течении 20 минут. Если же окажется, что у вас нету скрина, pts за данную карту вам не засчитают.
- Если команда подозревает другую игровую команду в нарушениях правил, они должны предоставить доказательства! 
- Каждая команда обязана иметь видеозаписи продолжительностью минимум 3 минуты с голосами всех игроков на каждом матче и предоставить их по требованию организаторов, в случае возникновения каких-либо подозрений или спорных вопросов.

- Все матчи проводятся на сервере Европа.
- Продвинутое лобби.
Режим squad | TPP SQUAD.
1,2 х зона| 2х - лут | тимм-плеер.

На случай одинакового количества pts между командами, победитель определяется таким образом: wwcd | kills | points

✏️Система начисления pts:
1 place - 10 pts
2 place - 6 pts
3 place - 5 pts
4 place - 4 pts
5 place - 3 pts
6 place - 2 pts 
7-8 place - 1 pts
9 и более - 0 pts
1 kill - 1 pts
- соло/дуо игрокам pts не засчитываются.

Доступ к cap-chat будет предоставлен в 14:00-16:00 по московскому времени.
- Капитан/менеджер должен подтвердить или же отказаться  от слота до 17:00 (мск) в случае отсутствия этого действия - слот аннулируется.
- Время проведения матчей может меняться по техническим причинам, капитанов команд об этом будут оповещать в cap-chat.

📌Добавление дополнительного менеджера/капитана по примеру:
- +cap @tg скину/скинуть ссылку
- Айди публикуется за 7-10 мин до начала игр.
- Максимальная задержка 1-2 мин.
В связи с техническими проблемами, хост имеет право отказать вам в задержке на определенной карте (или картах).`}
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

            <div className="bg-zinc-800/30 p-4 rounded-lg border border-zinc-700/50">
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Ваш числовой Telegram ID (Капитан) <span className="text-red-400">*</span>
              </label>
              <p className="text-xs text-zinc-400 mb-2">
                Узнать ID можно у бота <a href="https://t.me/userinfobot" target="_blank" className="text-blue-400 underline">@userinfobot</a>. Это обязательно для проверки подписки.
              </p>
              <input type="text" required value={captainTgId} onChange={(e) => setCaptainTgId(e.target.value)} className="w-full px-4 py-2 border rounded-lg bg-zinc-800 border-zinc-700 text-white" placeholder="Например: 123456789" />
            </div>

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