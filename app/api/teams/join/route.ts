import { NextResponse } from "next/server";
import { getDb } from "../../../../lib/db";

export async function POST(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ error: "Войдите в профиль" }, { status: 401 });

  const { code } = await request.json();
  if (!code) return NextResponse.json({ error: "Нет кода приглашения" }, { status: 400 });

  const db = await getDb();
  try {
    const teamRes = await db.query('SELECT * FROM "Team" WHERE "inviteCode" = $1', [String(code).trim()]);
    const team = teamRes.rows[0];
    if (!team) return NextResponse.json({ error: "Приглашение недействительно" }, { status: 404 });

    const existing = await db.query(
      `SELECT t.id FROM "Team" t
       LEFT JOIN "TeamMember" tm ON tm."teamId" = t.id
       WHERE t."ownerTelegramId" = $1 OR tm."telegramId" = $1
       LIMIT 1`,
      [tgId]
    );
    if (existing.rows.length > 0) {
      return NextResponse.json({ error: "Вы уже состоите в команде (максимум 1)" }, { status: 400 });
    }

    const userRes = await db.query('SELECT * FROM "User" WHERE "telegramId" = $1', [tgId]);
    const user = userRes.rows[0];
    if (!user) return NextResponse.json({ error: "Аккаунт не найден" }, { status: 404 });
    if (!user.gameNick || !user.pubgId) {
      return NextResponse.json({ error: "Заполните ник и PUBG ID в профиле" }, { status: 400 });
    }

    await db.query(
      'INSERT INTO "TeamMember" ("teamId", "telegramId", "gameNick", "pubgId", "tgUsername", "role") VALUES ($1,$2,$3,$4,$5,$6)',
      [team.id, tgId, user.gameNick, user.pubgId, user.tgUsername || user.username || null, "player"]
    );

    return NextResponse.json({ ok: true, teamName: team.name });
  } finally {
    await db.end();
  }
}