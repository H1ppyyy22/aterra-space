"use client";
import { useEffect, useState } from "react";

type TeamMember = {
  id: number;
  gameNick: string;
  pubgId: string;
  tgUsername: string | null;
  role: string;
};

type Team = {
  id: number;
  name: string;
  members: TeamMember[];
};

export default function Profile() {
  const [user, setUser] = useState<any>(null);
  const [tgId, setTgId] = useState<string | null>(null);
  const [tgIdInput, setTgIdInput] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const [newTeamName, setNewTeamName] = useState("");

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
    setUser(d.user);
    if (d.user) {
      const tr = await fetch("/api/teams", { headers: { "x-telegram-id": id } });
      const td = await tr.json();
      setTeams(td.teams || []);
    }
  }

  async function register() {
    setError("");
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "register", telegramId: tgIdInput.trim(), username, displayName }),
    });
    const d = await res.json();
    if (res.ok) {
      localStorage.setItem("tgId", tgIdInput.trim());
      setTgId(tgIdInput.trim());
      loadUser(tgIdInput.trim());
    } else setError(d.error || "Ошибка");
  }

  async function login() {
    setError("");
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "login", telegramId: tgIdInput.trim() }),
    });
    const d = await res.json();
    if (res.ok) {
      localStorage.setItem("tgId", tgIdInput.trim());
      setTgId(tgIdInput.trim());
      loadUser(tgIdInput.trim());
    } else setError(d.error || "Ошибка");
  }

  function logout() {
    localStorage.removeItem("tgId");
    setTgId(null);
    setUser(null);
    setTeams([]);
  }

  async function createTeam() {
    if (!newTeamName.trim() || !tgId) return;
    const res = await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-telegram-id": tgId },
      body: JSON.stringify({ name: newTeamName.trim() }),
    });
    if (res.ok) {
      setNewTeamName("");
      loadUser(tgId);
    }
  }

  async function addMember(teamId: number, member: any) {
    const res = await fetch("/api/teams", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-telegram-id": tgId! },
      body: JSON.stringify({ teamId, member }),
    });
    if (res.ok) loadUser(tgId!);
  }

  async function deleteMember(teamId: number, memberId: number) {
    const res = await fetch(`/api/teams?teamId=${teamId}&memberId=${memberId}`, {
      method: "DELETE",
      headers: { "x-telegram-id": tgId! },
    });
    if (res.ok) loadUser(tgId!);
  }

  async function deleteTeam(teamId: number) {
    if (!confirm("Удалить команду?")) return;
    const res = await fetch(`/api/teams?teamId=${teamId}`, {
      method: "DELETE",
      headers: { "x-telegram-id": tgId! },
    });
    if (res.ok) loadUser(tgId!);
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto p-8 py-16">
        <h1 className="text-3xl font-bold mb-6 text-white text-center">Вход / Регистрация</h1>
        <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 space-y-4">
          <p className="text-sm text-zinc-400">
            Чтобы зарегистрироваться, сначала запустите бота <b className="text-zinc-200">@aterratoutbot</b> командой <code>/start</code> и подпишитесь на каналы спонсоров.
          </p>
          <input
            className="w-full px-3 py-2 bg-zinc-800 rounded border border-zinc-700 text-white"
            placeholder="Ваш Telegram ID (число)"
            value={tgIdInput}
            onChange={(e) => setTgIdInput(e.target.value)}
          />
          <input
            className="w-full px-3 py-2 bg-zinc-800 rounded border border-zinc-700 text-white"
            placeholder="Username (для регистрации)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            className="w-full px-3 py-2 bg-zinc-800 rounded border border-zinc-700 text-white"
            placeholder="Отображаемое имя"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="flex gap-2">
            <button onClick={register} className="flex-1 bg-blue-600 hover:bg-blue-700 py-2 rounded font-bold text-white">
              Зарегистрироваться
            </button>
            <button onClick={login} className="flex-1 bg-zinc-700 hover:bg-zinc-600 py-2 rounded font-bold text-white">
              Войти
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-8 py-16">
      <h1 className="text-4xl font-bold mb-8 text-white">Профиль</h1>
      <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800 mb-8 flex justify-between items-center">
        <div>
          <p className="text-zinc-300 text-lg">👤 {user.displayName || user.username || "Игрок"}</p>
          <p className="text-zinc-500 text-sm">Telegram ID: {user.telegramId}</p>
          {user.isAdmin && <span className="text-yellow-400 font-bold text-sm">👑 Администратор</span>}
        </div>
        <button onClick={logout} className="text-sm text-zinc-400 hover:text-white underline">Выйти</button>
      </div>

      <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800">
        <h2 className="text-2xl font-bold mb-4 text-white">Мои команды</h2>
        <div className="flex gap-2 mb-6">
          <input
            className="flex-1 px-3 py-2 bg-zinc-800 rounded border border-zinc-700 text-white"
            placeholder="Название новой команды"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
          />
          <button onClick={createTeam} className="bg-blue-600 hover:bg-blue-700 px-5 py-2 rounded font-bold text-white">
            Создать
          </button>
        </div>

        {teams.length === 0 && <p className="text-zinc-500">У вас пока нет команд.</p>}

        {teams.map((t) => (
          <div key={t.id} className="mb-4 p-4 bg-zinc-800/50 rounded-lg border border-zinc-700/50">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-blue-400 text-lg">{t.name}</h3>
              <button onClick={() => deleteTeam(t.id)} className="text-red-400 hover:text-red-300 text-sm">Удалить</button>
            </div>
            <ul className="text-sm text-zinc-300 mb-3 space-y-1">
              {t.members.map((m) => (
                <li key={m.id} className="flex justify-between items-center">
                  <span>
                    {m.gameNick} (ID: {m.pubgId}, TG: {m.tgUsername || "—"})
                  </span>
                  <button onClick={() => deleteMember(t.id, m.id)} className="text-red-400 hover:text-red-300 text-xs">✕</button>
                </li>
              ))}
              {t.members.length === 0 && <li className="text-zinc-500">Нет участников</li>}
            </ul>
            <MemberForm onAdd={(member) => addMember(t.id, member)} />
          </div>
        ))}
      </div>
    </div>
  );
}

function MemberForm({ onAdd }: { onAdd: (m: any) => void }) {
  const [gameNick, setGameNick] = useState("");
  const [pubgId, setPubgId] = useState("");
  const [tgUsername, setTgUsername] = useState("");
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      <input className="px-2 py-1 bg-zinc-800 rounded border border-zinc-700 text-white text-sm" placeholder="Ник" value={gameNick} onChange={(e) => setGameNick(e.target.value)} />
      <input className="px-2 py-1 bg-zinc-800 rounded border border-zinc-700 text-white text-sm" placeholder="PUBG ID" value={pubgId} onChange={(e) => setPubgId(e.target.value)} />
      <input className="px-2 py-1 bg-zinc-800 rounded border border-zinc-700 text-white text-sm" placeholder="@tg" value={tgUsername} onChange={(e) => setTgUsername(e.target.value)} />
      <button
        onClick={() => {
          if (!gameNick.trim() || !pubgId.trim()) return;
          onAdd({ gameNick, pubgId, tgUsername });
          setGameNick(""); setPubgId(""); setTgUsername("");
        }}
        className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-white text-sm font-bold"
      >
        + Добавить
      </button>
    </div>
  );
}