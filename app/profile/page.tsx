"use client";
import { useEffect, useState } from "react";

type Member = { id: number; gameNick: string; pubgId: string; tgUsername?: string | null; role: string; };
type Team = { id: number; name: string; ownerTelegramId: string; inviteCode?: string | null; members: Member[]; };

export default function Profile() {
  const [user, setUser] = useState<any>(null);
  const [tgId, setTgId] = useState<string | null>(null);
  const [team, setTeam] = useState<Team | null>(null);

  const [mode, setMode] = useState<"login" | "register">("login");
  const [tgIdInput, setTgIdInput] = useState("");
  const [loginUsername, setLoginUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [gameNick, setGameNick] = useState("");
  const [pubgId, setPubgId] = useState("");
  const [tgUsername, setTgUsername] = useState("");
  const [error, setError] = useState("");
  const [newTeamName, setNewTeamName] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("tgId");
    if (stored) {
      setTgId(stored);
      loadUser(stored);
    }
  }, []);

  async function loadUser(id: string) {
    const res = await fetch("/api/auth", { headers: { "x-telegram-id": id } });
    const d = await res.json();
    if (d.user) {
      setUser(d.user);
      setDisplayName(d.user.displayName || "");
      setGameNick(d.user.gameNick || "");
      setPubgId(d.user.pubgId || "");
      setTgUsername(d.user.username || "");
      loadTeam(id);
    } else {
      setUser(null);
    }
  }

  async function loadTeam(id: string) {
    const res = await fetch("/api/teams", { headers: { "x-telegram-id": id } });
    const d = await res.json();
    setTeam(d.team || null);
  }

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (mode === "login") {
      if (!loginUsername.trim() || !password) {
        setError("Введите username и пароль");
        return;
      }
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", tgUsername: loginUsername.trim(), password }),
      });
      const d = await res.json();
      if (res.ok && d.user) {
        localStorage.setItem("tgId", d.user.telegramId);
        setTgId(d.user.telegramId);
        setPassword("");
        loadUser(d.user.telegramId);
      } else setError(d.error || "Ошибка входа");
      return;
    }

    if (!tgIdInput.trim() || !password || !tgUsername.trim()) {
      setError("Заполните Telegram ID, username и пароль");
      return;
    }
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "register",
        telegramId: tgIdInput.trim(),
        password,
        tgUsername: tgUsername.trim(),
        displayName,
        gameNick,
        pubgId,
      }),
    });
    const d = await res.json();
    if (res.ok && d.user) {
      localStorage.setItem("tgId", d.user.telegramId);
      setTgId(d.user.telegramId);
      setPassword("");
      loadUser(d.user.telegramId);
    } else setError(d.error || "Ошибка регистрации");
  }

  async function saveProfile() {
    if (!tgId) return;
    setError("");
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update",
        telegramId: tgId,
        displayName,
        gameNick,
        pubgId,
        tgUsername,
      }),
    });
    const d = await res.json();
    if (res.ok) setUser(d.user);
    else setError(d.error || "Ошибка сохранения");
  }

  function logout() {
    localStorage.removeItem("tgId");
    setTgId(null);
    setUser(null);
    setTeam(null);
  }

  async function createTeam() {
    if (!newTeamName.trim() || !tgId) return;
    setError("");
    const res = await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-telegram-id": tgId },
      body: JSON.stringify({ name: newTeamName.trim() }),
    });
    const d = await res.json();
    if (res.ok) {
      setNewTeamName("");
      loadTeam(tgId);
    } else setError(d.error || "Ошибка");
  }

  async function deleteTeam() {
    if (!team || !tgId) return;
    if (!confirm("Удалить команду? Все участники будут исключены.")) return;
    const res = await fetch(`/api/teams?teamId=${team.id}`, {
      method: "DELETE",
      headers: { "x-telegram-id": tgId },
    });
    if (res.ok) loadTeam(tgId);
  }

  async function leaveTeam() {
    if (!team || !tgId) return;
    if (!confirm("Выйти из команды?")) return;
    const res = await fetch(`/api/teams?teamId=${team.id}`, {
      method: "DELETE",
      headers: { "x-telegram-id": tgId },
    });
    if (res.ok) loadTeam(tgId);
  }

  // 👇 НОВАЯ ФУНКЦИЯ: капитан исключает участника
  async function removeMember(memberId: number) {
    if (!team || !tgId) return;
    if (!confirm("Исключить участника из команды?")) return;
    const res = await fetch(`/api/teams?teamId=${team.id}&memberId=${memberId}`, {
      method: "DELETE",
      headers: { "x-telegram-id": tgId },
    });
    if (res.ok) {
      loadTeam(tgId);
    } else {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "Не удалось исключить участника");
    }
  }

  function copyInvite() {
    if (!team?.inviteCode) return;
    const link = `${window.location.origin}/join/${team.inviteCode}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto p-8 py-16">
        <h1 className="text-3xl font-bold mb-6 text-white text-center">
          {mode === "login" ? "Вход" : "Регистрация"}
        </h1>

        <form onSubmit={submitAuth} className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 space-y-3">
          {mode === "login" && (
            <>
              <p className="text-sm text-zinc-400">
                Вход по <b className="text-zinc-200">Telegram username</b> и паролю, указанным при регистрации.
              </p>
              <input
                className="w-full px-3 py-2 bg-zinc-800 rounded text-white"
                placeholder="Telegram username (например @nick)"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
              />
              <input
                type="password"
                className="w-full px-3 py-2 bg-zinc-800 rounded text-white"
                placeholder="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </>
          )}

          {mode === "register" && (
            <>
              <div className="text-sm text-zinc-400 space-y-1">
                <p>
                  Telegram ID — это <b>числовое значение</b>, а не @username. Узнать его можно у бота{" "}
                  <a href="https://t.me/userinfobot" target="_blank" className="text-blue-400 underline">
                    @userinfobot
                  </a>{" "}
                  — нажмите Start, бот пришлёт «Id: …».
                </p>
                <p>
                  Перед регистрацией запустите бота{" "}
                  <b className="text-zinc-200">@aterratourbot</b> командой <code>/start</code> и подпишитесь на каналы спонсоров.
                </p>
              </div>

              <input
                className="w-full px-3 py-2 bg-zinc-800 rounded text-white"
                placeholder="Telegram ID (число)"
                value={tgIdInput}
                onChange={(e) => setTgIdInput(e.target.value)}
              />
              <input
                className="w-full px-3 py-2 bg-zinc-800 rounded text-white"
                placeholder="Telegram username (например @nick) — для входа"
                value={tgUsername}
                onChange={(e) => setTgUsername(e.target.value)}
              />
              <input
                type="password"
                className="w-full px-3 py-2 bg-zinc-800 rounded text-white"
                placeholder="Пароль (минимум 6 символов)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <input
                className="w-full px-3 py-2 bg-zinc-800 rounded text-white"
                placeholder="Отображаемое имя"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <input
                className="w-full px-3 py-2 bg-zinc-800 rounded text-white"
                placeholder="Ник в PUBG"
                value={gameNick}
                onChange={(e) => setGameNick(e.target.value)}
              />
              <input
                className="w-full px-3 py-2 bg-zinc-800 rounded text-white"
                placeholder="PUBG ID"
                value={pubgId}
                onChange={(e) => setPubgId(e.target.value)}
              />
            </>
          )}

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 py-2 rounded font-bold text-white">
            {mode === "login" ? "Войти" : "Зарегистрироваться"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
            className="w-full text-sm text-zinc-400 hover:text-white underline"
          >
            {mode === "login" ? "Нет аккаунта? Зарегистрироваться" : "Уже есть аккаунт? Войти"}
          </button>
        </form>
      </div>
    );
  }

  const isOwner = team?.ownerTelegramId === tgId;

  return (
    <div className="max-w-4xl mx-auto p-8 py-16">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-white">Профиль</h1>
        <button onClick={logout} className="text-sm text-zinc-400 hover:text-white underline">
          Выйти
        </button>
      </div>

      <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 mb-8">
        <h2 className="text-xl font-bold mb-4 text-white">Данные игрока</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input className="px-3 py-2 bg-zinc-800 rounded text-white" placeholder="Отображаемое имя" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          <input className="px-3 py-2 bg-zinc-800 rounded text-white" placeholder="Ник в PUBG" value={gameNick} onChange={(e) => setGameNick(e.target.value)} />
          <input className="px-3 py-2 bg-zinc-800 rounded text-white" placeholder="PUBG ID" value={pubgId} onChange={(e) => setPubgId(e.target.value)} />
          <input className="px-3 py-2 bg-zinc-800 rounded text-white" placeholder="Telegram username (для входа)" value={tgUsername} onChange={(e) => setTgUsername(e.target.value)} />
        </div>
        {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
        <button onClick={saveProfile} className="mt-4 bg-blue-600 hover:bg-blue-700 px-5 py-2 rounded font-bold text-white">
          Сохранить
        </button>
        <p className="text-zinc-500 text-xs mt-2">
          Telegram ID: {user.telegramId} {user.isAdmin && "· 👑 Админ"}
        </p>
      </div>

      <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800">
        <h2 className="text-xl font-bold mb-4 text-white">Команда</h2>
        {!team ? (
          <>
            <p className="text-zinc-400 text-sm mb-3">У вас пока нет команды. Можно создать только одну.</p>
            <div className="flex gap-2">
              <input className="flex-1 px-3 py-2 bg-zinc-800 rounded text-white" placeholder="Название команды" value={newTeamName} onChange={(e) => setNewTeamName(e.target.value)} />
              <button onClick={createTeam} className="bg-blue-600 hover:bg-blue-700 px-5 py-2 rounded font-bold text-white">Создать</button>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-blue-400 text-lg font-bold">{team.name}</h3>
              {isOwner ? (
                <button onClick={deleteTeam} className="text-red-400 hover:text-red-300 text-sm">Удалить команду</button>
              ) : (
                <button onClick={leaveTeam} className="text-red-400 hover:text-red-300 text-sm">Выйти из команды</button>
              )}
            </div>

            {isOwner && team.inviteCode && (
              <div className="bg-zinc-800 p-3 rounded mb-4 flex flex-col md:flex-row md:items-center gap-2">
                <span className="text-sm text-zinc-300">Ссылка-приглашение:</span>
                <code className="text-xs bg-zinc-900 px-2 py-1 rounded text-blue-300 break-all">
                  {typeof window !== "undefined" ? `${window.location.origin}/join/${team.inviteCode}` : ""}
                </code>
                <button onClick={copyInvite} className="bg-zinc-700 hover:bg-zinc-600 px-3 py-1 rounded text-white text-sm">
                  {copied ? "✅ Скопировано" : "Копировать"}
                </button>
              </div>
            )}

            <ul className="space-y-1 text-sm text-zinc-300">
              {team.members.map((m) => (
                <li key={m.id} className="bg-zinc-800 px-3 py-1.5 rounded flex justify-between items-center gap-2">
                  <span>
                    {m.gameNick} (PUBG ID: {m.pubgId}
                    {m.tgUsername ? `, ${m.tgUsername}` : ""})
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500">
                      {m.role === "captain" ? "капитан" : "игрок"}
                    </span>
                    {isOwner && m.role !== "captain" && (
                      <button
                        onClick={() => removeMember(m.id)}
                        title="Исключить участника"
                        className="text-red-400 hover:text-red-300 text-xs px-1"
                      >
                        ✕
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            {team.members.length < 3 && (
              <p className="text-red-400 text-xs mt-3">
                ⚠️ Для турнира нужно минимум 3 участника. Пригласите друзей по ссылке.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}