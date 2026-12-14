import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

function genCode() {
  return Math.random().toString(36).slice(2, 10);
}

async function getTeamForUser(db: any, tgId: string) {
  const res = await db.query(
    `SELECT t.* FROM "Team" t
     LEFT JOIN "TeamMember" tm ON tm."teamId" = t.id
     WHERE t."ownerTelegramId" = $1 OR tm."telegramId" = $1
     LIMIT 1`,
    [tgId]
  );
  return res.rows[0] || null;
}

async function getMembers(db: any, teamId: number) {
  const res = await db.query(
    'SELECT * FROM "TeamMember" WHERE "teamId" = $1 ORDER BY "id"',
    [teamId]
  );
  return res.rows;
}

export async function GET(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ team: null });

  const db = await getDb();
  try {
    const team = await getTeamForUser(db, tgId);
    if (!team) return NextResponse.json({ team: null });

    if (team.ownerTelegramId === tgId && !team.inviteCode) {
      const code = genCode();
      await db.query('UPDATE "Team" SET "inviteCode" = $1 WHERE "id" = $2', [code, team.id]);
      team.inviteCode = code;
    }

    const members = await getMembers(db, team.id);
    return NextResponse.json({ team: { ...team, members } });
  } finally {
    await db.end();
  }
}

export async function POST(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { name } = await request.json();
  if (!name || !name.trim()) {
    return NextResponse.json({ error: "Введите название команды" }, { status: 400 });
  }

  const db = await getDb();
  try {
    const existing = await getTeamForUser(db, tgId);
    if (existing) {
      return NextResponse.json({ error: "У вас уже есть команда. Максимум 1 команда на игрока." }, { status: 400 });
    }

    const userRes = await db.query('SELECT * FROM "User" WHERE "telegramId" = $1', [tgId]);
    const user = userRes.rows[0];
    if (!user) return NextResponse.json({ error: "Аккаунт не найден" }, { status: 404 });
    if (!user.gameNick || !user.pubgId) {
      return NextResponse.json({ error: "Сначала заполните ник и PUBG ID в профиле" }, { status: 400 });
    }

    const code = genCode();
    const teamRes = await db.query(
      'INSERT INTO "Team" ("name", "ownerTelegramId", "inviteCode") VALUES ($1, $2, $3) RETURNING *',
      [name.trim(), tgId, code]
    );
    const team = teamRes.rows[0];

    await db.query(
      'INSERT INTO "TeamMember" ("teamId", "telegramId", "gameNick", "pubgId", "tgUsername", "role") VALUES ($1,$2,$3,$4,$5,$6)',
      [team.id, tgId, user.gameNick, user.pubgId, user.tgUsername || user.username || null, "captain"]
    );

    const members = await getMembers(db, team.id);
    return NextResponse.json({ team: { ...team, members } });
  } finally {
    await db.end();
  }
}

export async function DELETE(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get("teamId");
  const memberId = searchParams.get("memberId");

  if (!teamId) return NextResponse.json({ error: "Не указан teamId" }, { status: 400 });

  const db = await getDb();
  try {
    const teamRes = await db.query('SELECT * FROM "Team" WHERE "id" = $1', [teamId]);
    const team = teamRes.rows[0];
    if (!team) return NextResponse.json({ error: "Команда не найдена" }, { status: 404 });

    // Удаление конкретного участника — только капитан
    if (memberId) {
      if (team.ownerTelegramId !== tgId) {
        return NextResponse.json({ error: "Только капитан может удалять участников" }, { status: 403 });
      }
      const del = await db.query(
        `DELETE FROM "TeamMember"
         WHERE "id" = $1 AND "teamId" = $2 AND "role" <> 'captain'
         RETURNING *`,
        [memberId, teamId]
      );
      if (del.rows.length === 0) {
        return NextResponse.json({ error: "Участник не найден (или это капитан)" }, { status: 404 });
      }
      return NextResponse.json({ ok: true, deleted: "member" });
    }

    // Без memberId: капитан удаляет команду, участник выходит сам
    if (team.ownerTelegramId === tgId) {
      await db.query('DELETE FROM "Team" WHERE "id" = $1', [teamId]);
      return NextResponse.json({ ok: true, deleted: "team" });
    }

    const del = await db.query(
      `DELETE FROM "TeamMember"
       WHERE "teamId" = $1 AND "telegramId" = $2 AND "role" <> 'captain'
       RETURNING *`,
      [teamId, tgId]
    );
    if (del.rows.length === 0) {
      return NextResponse.json({ error: "Вы не в этой команде" }, { status: 400 });
    }
    return NextResponse.json({ ok: true, deleted: "member" });
  } finally {
    await db.end();
  }
}