import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkSubscription } from "@/lib/telegram";

export async function GET(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ user: null });
  const db = await getDb();
  try {
    const res = await db.query('SELECT * FROM "User" WHERE "telegramId" = $1', [tgId]);
    return NextResponse.json({ user: res.rows[0] || null });
  } finally {
    await db.end();
  }
}

export async function POST(request: Request) {
  const body = await request.json();
  const { action, telegramId, username, displayName } = body;
  const db = await getDb();
  try {
    if (action === "register") {
      const botUser = await db.query('SELECT 1 FROM "BotUser" WHERE "telegramId" = $1', [telegramId]);
      if (botUser.rows.length === 0) {
        return NextResponse.json({ error: "Сначала запустите бота @aterratoutbot и нажмите /start" }, { status: 400 });
      }
      const { ok, unsubscribed } = await checkSubscription(telegramId);
      if (!ok) {
        return NextResponse.json({ error: `Вы не подписаны на: ${unsubscribed.join(", ")}` }, { status: 400 });
      }
      const adminCheck = await db.query('SELECT 1 FROM "Admin" WHERE "telegramId" = $1', [telegramId]);
      const isAdminUser = adminCheck.rows.length > 0 || telegramId === process.env.TELEGRAM_CHAT_ID;
      const res = await db.query(
        `INSERT INTO "User" ("telegramId", "username", "displayName", "isAdmin", "verified")
         VALUES ($1, $2, $3, $4, TRUE)
         ON CONFLICT ("telegramId") DO UPDATE SET "username" = $2, "displayName" = $3, "isAdmin" = $4, "verified" = TRUE
         RETURNING *`,
        [telegramId, username || null, displayName || null, isAdminUser]
      );
      return NextResponse.json({ user: res.rows[0] });
    }
    if (action === "login") {
      const res = await db.query('SELECT * FROM "User" WHERE "telegramId" = $1', [telegramId]);
      if (res.rows.length === 0) {
        return NextResponse.json({ error: "Аккаунт не найден. Зарегистрируйтесь." }, { status: 404 });
      }
      return NextResponse.json({ user: res.rows[0] });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } finally {
    await db.end();
  }
}