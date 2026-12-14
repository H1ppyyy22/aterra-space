import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { checkSubscription } from "@/lib/telegram";

export async function GET(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ user: null });
  const db = await getDb();
  try {
    const res = await db.query(
      `SELECT "id","telegramId","username","displayName","gameNick","pubgId","tgUsername","isAdmin","verified","createdAt"
       FROM "User" WHERE "telegramId"=$1`,
      [tgId]
    );
    return NextResponse.json({ user: res.rows[0] || null });
  } finally {
    await db.end();
  }
}

export async function POST(request: Request) {
  const body = await request.json();
  const { action, telegramId, password, displayName, gameNick, pubgId, tgUsername } = body;
  const db = await getDb();

  try {
    if (action === "register") {
      if (!telegramId || !password) {
        return NextResponse.json({ error: "Укажите Telegram ID и пароль" }, { status: 400 });
      }
      if (String(password).length < 6) {
        return NextResponse.json({ error: "Пароль должен быть не менее 6 символов" }, { status: 400 });
      }

      const botUser = await db.query('SELECT 1 FROM "BotUser" WHERE "telegramId"=$1', [telegramId]);
      if (botUser.rows.length === 0) {
        return NextResponse.json(
          { error: "Сначала запустите бота @aterratoutbot и нажмите /start" },
          { status: 400 }
        );
      }

      const { ok, unsubscribed } = await checkSubscription(telegramId);
      if (!ok) {
        return NextResponse.json(
          { error: `Вы не подписаны на: ${unsubscribed.join(", ")}` },
          { status: 400 }
        );
      }

      const existing = await db.query('SELECT "password" FROM "User" WHERE "telegramId"=$1', [telegramId]);
      if (existing.rows.length > 0 && existing.rows[0].password) {
        return NextResponse.json(
          { error: "Аккаунт уже зарегистрирован. Войдите с паролем." },
          { status: 400 }
        );
      }

      const adminCheck = await db.query('SELECT 1 FROM "Admin" WHERE "telegramId"=$1', [telegramId]);
      const isAdminUser = adminCheck.rows.length > 0 || telegramId === process.env.TELEGRAM_CHAT_ID;

      const hash = bcrypt.hashSync(String(password), 10);
      const cleanUsername = tgUsername ? String(tgUsername).replace(/^@/, "") : null;

      const res = await db.query(
        `INSERT INTO "User" ("telegramId","password","username","displayName","gameNick","pubgId","tgUsername","isAdmin","verified")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,TRUE)
         ON CONFLICT ("telegramId") DO UPDATE SET
           "password" = EXCLUDED."password",
           "username" = COALESCE(EXCLUDED."username", "User"."username"),
           "displayName" = COALESCE(EXCLUDED."displayName", "User"."displayName"),
           "gameNick" = COALESCE(EXCLUDED."gameNick", "User"."gameNick"),
           "pubgId" = COALESCE(EXCLUDED."pubgId", "User"."pubgId"),
           "tgUsername" = COALESCE(EXCLUDED."tgUsername", "User"."tgUsername"),
           "isAdmin" = EXCLUDED."isAdmin",
           "verified" = TRUE
         RETURNING "id","telegramId","username","displayName","gameNick","pubgId","tgUsername","isAdmin","verified","createdAt"`,
        [telegramId, hash, cleanUsername, displayName || null, gameNick || null, pubgId || null, tgUsername || null, isAdminUser]
      );
      return NextResponse.json({ user: res.rows[0] });
    }

    if (action === "login") {
      if (!telegramId || !password) {
        return NextResponse.json({ error: "Укажите Telegram ID и пароль" }, { status: 400 });
      }

      const res = await db.query('SELECT * FROM "User" WHERE "telegramId"=$1', [telegramId]);
      const user = res.rows[0];
      if (!user) {
        return NextResponse.json({ error: "Аккаунт не найден. Зарегистрируйтесь." }, { status: 404 });
      }
      if (!user.password) {
        return NextResponse.json(
          { error: "Пароль не установлен. Пройдите регистрацию на сайте." },
          { status: 400 }
        );
      }

      const match = bcrypt.compareSync(String(password), user.password);
      if (!match) {
        return NextResponse.json({ error: "Неверный пароль" }, { status: 401 });
      }

      delete user.password;
      return NextResponse.json({ user });
    }

    if (action === "update") {
      if (!telegramId) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
      const cleanUsername = tgUsername ? String(tgUsername).replace(/^@/, "") : null;

      const res = await db.query(
        `UPDATE "User" SET
           "displayName"=$2,
           "gameNick"=$3,
           "pubgId"=$4,
           "tgUsername"=$5,
           "username"=COALESCE($6, "username")
         WHERE "telegramId"=$1
         RETURNING "id","telegramId","username","displayName","gameNick","pubgId","tgUsername","isAdmin","verified","createdAt"`,
        [telegramId, displayName || null, gameNick || null, pubgId || null, tgUsername || null, cleanUsername]
      );
      if (res.rows.length === 0) return NextResponse.json({ error: "Аккаунт не найден" }, { status: 404 });
      return NextResponse.json({ user: res.rows[0] });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } finally {
    await db.end();
  }
}