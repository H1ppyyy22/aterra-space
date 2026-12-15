"use client";
import { useEffect, useState } from "react";

type NewsItem = {
  id: number;
  title: string;
  content: string;
  createdAt: string;
};

type User = {
  id: number;
  telegramId: string;
  username: string | null;
  displayName: string | null;
  gameNick: string | null;
  pubgId: string | null;
  tgUsername: string | null;
  isAdmin: boolean;
  verified: boolean;
  createdAt: string;
};

export default function Info() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tgId, setTgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingNews, setLoadingNews] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      // уводим первый setState из синхронной части эффекта
      await Promise.resolve();
      if (cancelled) return;

      const stored =
        typeof window !== "undefined" ? localStorage.getItem("tgId") : null;
      setTgId(stored);

      setLoadingNews(true);
      try {
        const res = await fetch("/api/news", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        if (!cancelled) setNews(d.news || []);
      } catch (e: unknown) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : "ошибка сети";
          setError(`Не удалось загрузить новости: ${msg}`);
        }
      } finally {
        if (!cancelled) setLoadingNews(false);
      }

      if (stored) {
        try {
          const r = await fetch("/api/auth", {
            headers: { "x-telegram-id": stored },
          });
          const d = await r.json();
          if (!cancelled) setUser(d.user);
        } catch {
          // не критично
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function publish() {
    if (!title.trim() || !content.trim()) return;
    if (!tgId) {
      setError("Войдите в профиль как администратор");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/news", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-telegram-id": tgId },
        body: JSON.stringify({ title: title.trim(), content: content.trim() }),
      });
      const d = await res.json();
      if (res.ok) {
        setNews([d.news, ...news]);
        setTitle("");
        setContent("");
      } else {
        setError(d.error || "Ошибка публикации");
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "";
      setError(`Ошибка сети: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  async function remove(id: number) {
    if (!confirm("Удалить новость?")) return;
    if (!tgId) return;
    const res = await fetch(`/api/news?id=${id}`, {
      method: "DELETE",
      headers: { "x-telegram-id": tgId },
    });
    if (res.ok) {
      setNews(news.filter((n) => n.id !== id));
    } else {
      const d = await res.json().catch(() => ({}));
      alert(d.error || "Не удалось удалить");
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-8 py-16">
      <h1 className="text-4xl font-bold mb-8 text-center text-white">Информация</h1>

      {user?.isAdmin && (
        <div className="bg-zinc-900 p-6 rounded-xl mb-8 border border-zinc-800">
          <h2 className="text-xl font-bold mb-4 text-blue-400">📝 Новая публикация</h2>
          <input
            className="w-full mb-2 px-3 py-2 bg-zinc-800 rounded border border-zinc-700 text-white"
            placeholder="Заголовок"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="w-full mb-3 px-3 py-2 bg-zinc-800 rounded border border-zinc-700 text-white h-32"
            placeholder="Текст новости"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          {error && <p className="text-red-400 text-sm mb-2">{error}</p>}
          <button
            onClick={publish}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded font-bold text-white disabled:opacity-50"
          >
            {loading ? "Публикация..." : "Опубликовать"}
          </button>
        </div>
      )}

      {!user?.isAdmin && error && (
        <p className="text-red-400 text-center mb-4 text-sm">{error}</p>
      )}

      {loadingNews ? (
        <p className="text-zinc-500 text-center">Загрузка...</p>
      ) : (
        <div className="space-y-6">
          {news.map((n) => (
            <div key={n.id} className="bg-zinc-900 p-6 rounded-xl border border-zinc-800">
              <div className="flex justify-between items-start mb-2">
                <h2 className="text-2xl font-bold text-white">{n.title}</h2>
                {user?.isAdmin && (
                  <button
                    onClick={() => remove(n.id)}
                    className="text-red-400 hover:text-red-300 text-sm"
                    title="Удалить новость"
                  >
                    ✕
                  </button>
                )}
              </div>
              <p className="text-zinc-300 whitespace-pre-wrap">{n.content}</p>
              <p
                className="text-xs text-zinc-500 mt-4"
                suppressHydrationWarning
              >
                {new Date(n.createdAt).toLocaleString("ru-RU")}
              </p>
            </div>
          ))}
          {news.length === 0 && !loadingNews && (
            <p className="text-zinc-500 text-center">Пока нет новостей.</p>
          )}
        </div>
      )}
    </div>
  );
}