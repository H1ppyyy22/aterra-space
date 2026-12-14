import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET — список команд текущего пользователя с участниками
export async function GET(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ teams: [] });

  const db = await getDb();
  try {
    const teamsRes = await db.query(
      'SELECT * FROM "Team" WHERE "ownerTelegramId" = $1 ORDER BY "id" DESC',
      [tgId]
    );
    const teams = teamsRes.rows;
    for (const t of teams) {
      const members = await db.query(
        'SELECT * FROM "TeamMember" WHERE "teamId" = $1 ORDER BY "id"',
        [t.id]
      );
      t.members = members.rows;
    }
    return NextResponse.json({ teams });
  } finally {
    await db.end();
  }
}

// POST — создать команду
export async function POST(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { name } = await request.json();
  if (!name || !name.trim()) {
    return NextResponse.json({ error: "Введите название команды" }, { status: 400 });
  }

  const db = await getDb();
  try {
    const res = await db.query(
      'INSERT INTO "Team" ("name", "ownerTelegramId") VALUES ($1, $2) RETURNING *',
      [name.trim(), tgId]
    );
    return NextResponse.json({ team: res.rows[0] });
  } finally {
    await db.end();
  }
}

// PUT — добавить участника в команду (только владелец)
export async function PUT(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { teamId, member } = await request.json();
  if (!teamId || !member?.gameNick || !member?.pubgId) {
    return NextResponse.json({ error: "Заполните ник и PUBG ID" }, { status: 400 });
  }

  const db = await getDb();
  try {
    const team = await db.query(
      'SELECT * FROM "Team" WHERE "id" = $1 AND "ownerTelegramId" = $2',
      [teamId, tgId]
    );
    if (team.rows.length === 0) {
      return NextResponse.json({ error: "Команда не найдена" }, { status: 404 });
    }

    const res = await db.query(
      `INSERT INTO "TeamMember" ("teamId", "telegramId", "gameNick", "pubgId", "tgUsername", "role")
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        teamId,
        member.telegramId || null,
        member.gameNick.trim(),
        member.pubgId.trim(),
        member.tgUsername || null,
        member.role || "player",
      ]
    );
    return NextResponse.json({ member: res.rows[0] });
  } finally {
    await db.end();
  }
}

// DELETE — удалить участника или команду
export async function DELETE(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get("teamId");
  const memberId = searchParams.get("memberId");

  const db = await getDb();
  try {
    // Проверяем, что команда принадлежит пользователю
    const team = await db.query(
      'SELECT * FROM "Team" WHERE "id" = $1 AND "ownerTelegramId" = $2',
      [teamId, tgId]
    );
    if (team.rows.length === 0) {
      return NextResponse.json({ error: "Команда не найдена" }, { status: 404 });
    }

    if (memberId) {
      await db.query('DELETE FROM "TeamMember" WHERE "id" = $1 AND "teamId" = $2', [memberId, teamId]);
    } else {
      await db.query('DELETE FROM "Team" WHERE "id" = $1', [teamId]);
    }
    return NextResponse.json({ ok: true });
  } finally {
    await db.end();
  }
}