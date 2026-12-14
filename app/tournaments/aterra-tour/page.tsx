"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const SPONSOR_CHANNELS = [
  { name: "Канал Aterra Team", url: "https://t.me/AterraTeam_Pubg" },
  { name: "Канал Twitch Ablom", url: "https://t.me/ABLOM_PUBGYT" },
];

const RULES_TEXT = `Регламент:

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
В связи с техническими проблемами, хост имеет право отказать вам в задержке на определенной карте (или картах).`;

type TeamMember = {
  id: number;
  gameNick: string;
  pubgId: string;
  tgUsername?: string | null;
  role?: string;
};

type Team = {
  id: number;
  name: string;
  ownerTelegramId: string;
  inviteCode?: string | null;
  members?: TeamMember[];
};

export default function AterraTour() {
  const [tgId, setTgId] = useState<string | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [group, setGroup] = useState("");
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [loadingTeam, setLoadingTeam] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("tgId");
    setTgId(stored);
    if (stored) {
      fetch("/api/teams", { headers: { "x-telegram-id": stored } })
        .then((r) => r.json())
        .then((d) => setTeam(d.team || null))
        .finally(() => setLoadingTeam(false));
    } else {
      setLoadingTeam(false);
    }
  }, []);

  const membersCount = team?.members?.length || 0;
  const canSubmit = !!tgId && !!team && membersCount >= 3 && !!group && !isSubmitting;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!tgId) {
      setStatus("❌ Войдите в профиль, чтобы подать заявку");
      return;
    }
    if (!team) {
      setStatus("❌ У вас нет команды. Создайте её в профиле.");
      return;
    }
    if (membersCount < 3) {
      setStatus("❌ В команде должно быть минимум 3 участника. Пригласите игроков по ссылке в профиле.");
      return;
    }
    if (!group) {
      setStatus("❌ Выберите группу");
      return;
    }

    setIsSubmitting(true);
    setStatus("Отправка...");

    try {
      const res = await fetch("/api/tournament-register", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-telegram-id": tgId },
        body: JSON.stringify({ slug: "aterra", teamId: team.id, group }),
      });
      const d = await res.json();
      if (res.ok) {
        setStatus("✅ Заявка отправлена на модерацию! Мы уведомим вас о решении.");
        setGroup("");
      } else {
        setStatus(`❌ ${d.error || "Ошибка при регистрации"}`);
      }
    } catch {
      setStatus("❌ Ошибка сети");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <Link href="/tournaments" className="text-blue-400 hover:underline mb-6 inline-block">
        &larr; Назад к списку
      </Link>

      <div className="bg-zinc-900 p-8 rounded-xl border border-zinc-800 shadow-2xl">
        <h1 className="text-3xl font-bold text-white mb-2 text-center">ATERRA TOUR</h1>
        <p className="text-zinc-400 text-center mb-8">Регистрация участников</p>

        <div className="mb-8">
          <button
            type="button"
            onClick={() => setShowRules(!showRules)}
            className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 px-4 rounded-lg flex justify-between items-center"
          >
            <span>📜 Регламент и правила</span>
            <span>{showRules ? "▲ Скрыть" : "▼ Показать"}</span>
          </button>
          {showRules && (
            <div className="mt-4 p-6 bg-zinc-950 rounded-lg border border-zinc-800 text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap font-mono overflow-x-auto">
              {RULES_TEXT}
            </div>
          )}
        </div>

        {!tgId ? (
          <div className="text-center">
            <p className="text-zinc-300 mb-4">Чтобы подать заявку, войдите в профиль.</p>
            <Link
              href="/profile"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg inline-block"
            >
              Перейти в профиль
            </Link>
          </div>
        ) : loadingTeam ? (
          <p className="text-zinc-400 text-center">Загрузка команды...</p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {/* Группа */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">Выберите группу</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {["A", "B", "C", "D"].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGroup(g)}
                    className={`py-3 rounded-lg font-bold border transition-all ${
                      group === g
                        ? "bg-blue-600 border-blue-500 text-white"
                        : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-blue-500"
                    }`}
                  >
                    Группа {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Команда */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">Ваша команда</label>
              {!team ? (
                <div className="bg-zinc-800/50 p-4 rounded-lg">
                  <p className="text-zinc-400 text-sm">
                    У вас нет команды.{" "}
                    <Link href="/profile" className="text-blue-400 underline">
                      Создайте её в профиле
                    </Link>{" "}
                    и пригласите участников по ссылке.
                  </p>
                </div>
              ) : (
                <div className="bg-zinc-800/50 p-4 rounded-lg border border-zinc-700/50">
                  <h3 className="font-bold text-blue-400 mb-2">{team.name}</h3>
                  <ul className="text-sm text-zinc-300 space-y-1">
                    {team.members?.map((m, i) => (
                      <li key={m.id}>
                        {i + 1}. {m.gameNick} (PUBG ID: {m.pubgId}
                        {m.tgUsername ? `, ${m.tgUsername}` : ""})
                      </li>
                    ))}
                  </ul>
                  {membersCount < 3 && (
                    <p className="text-red-400 text-xs mt-2">
                      ⚠️ Нужно минимум 3 участника. Пригласите друзей в профиле (ссылка-приглашение).
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Спонсоры */}
            <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-800/50">
              <p className="text-sm text-zinc-300 mb-2">
                Перед отправкой убедитесь, что вы подписаны на:
              </p>
              <ul className="list-disc list-inside text-sm text-blue-400">
                {SPONSOR_CHANNELS.map((ch, i) => (
                  <li key={i}>
                    <a href={ch.url} target="_blank" rel="noreferrer" className="hover:underline">
                      {ch.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg disabled:opacity-50"
            >
              {isSubmitting ? "Отправка..." : "Подать заявку"}
            </button>
          </form>
        )}

        {status && (
          <p className="mt-6 text-center font-bold text-lg text-zinc-200">{status}</p>
        )}
      </div>
    </div>
  );
}