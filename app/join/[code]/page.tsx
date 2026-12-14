"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Status = "loading" | "ok" | "error" | "not_logged";

function JoinContent() {
  const params = useParams<{ code: string }>();
  const code = params?.code ? String(params.code) : "";

  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("tgId") : null;
    if (!stored) {
      setStatus("not_logged");
      return;
    }

    (async () => {
      try {
        const res = await fetch("/api/teams/join", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-telegram-id": stored },
          body: JSON.stringify({ code }),
        });
        const d = await res.json();
        if (res.ok) {
          setStatus("ok");
          setMessage(`Вы вступили в команду «${d.teamName}»!`);
        } else {
          setStatus("error");
          setMessage(d.error || "Не удалось вступить");
        }
      } catch {
        setStatus("error");
        setMessage("Ошибка сети");
      }
    })();
  }, [code]);

  return (
    <div className="max-w-md mx-auto p-8 py-16 text-center">
      <h1 className="text-3xl font-bold mb-6 text-white">Приглашение в команду</h1>

      {status === "loading" && <p className="text-zinc-400">Проверяем приглашение...</p>}

      {status === "not_logged" && (
        <div className="bg-zinc-900 p-6 rounded-xl border border-zinc-800">
          <p className="text-zinc-300 mb-4">Чтобы вступить в команду, войдите в профиль.</p>
          <Link
            href="/profile"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded inline-block"
          >
            Перейти в профиль
          </Link>
        </div>
      )}

      {status === "ok" && (
        <div className="bg-zinc-900 p-6 rounded-xl border border-green-700/50">
          <p className="text-green-400 font-bold mb-4">✅ {message}</p>
          <Link
            href="/profile"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded inline-block"
          >
            В профиль
          </Link>
        </div>
      )}

      {status === "error" && (
        <div className="bg-zinc-900 p-6 rounded-xl border border-red-700/50">
          <p className="text-red-400 font-bold mb-4">❌ {message}</p>
          <Link
            href="/profile"
            className="bg-zinc-700 hover:bg-zinc-600 text-white font-bold py-2 px-6 rounded inline-block"
          >
            В профиль
          </Link>
        </div>
      )}
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<p className="text-zinc-400 text-center py-16">Загрузка...</p>}>
      <JoinContent />
    </Suspense>
  );
}