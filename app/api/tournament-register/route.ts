import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { checkSubscription, sendTelegram, isAdmin } from "@/lib/telegram";

// POST — капитан подаёт заявку командой
export async function POST(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const { slug, teamId, group } = await request.json();
  if (!slug || !teamId || !group) {
    return NextResponse.json({ error: "Не все поля заполнены" }, { status: 400 });
  }

  const { ok, unsubscribed } = await checkSubscription(tgId);
  if (!ok) {
    return NextResponse.json(
      { error: `Подпишитесь на: ${unsubscribed.join(", ")}` },
      { status: 400 }
    );
  }

  const db = await getDb();
  try {
    const teamRes = await db.query(
      'SELECT * FROM "Team" WHERE "id" = $1 AND "ownerTelegramId" = $2',
      [teamId, tgId]
    );
    if (teamRes.rows.length === 0) {
      return NextResponse.json({ error: "Команда не найдена" }, { status: 404 });
    }

    const membersRes = await db.query(
      'SELECT * FROM "TeamMember" WHERE "teamId" = $1 ORDER BY "id"',
      [teamId]
    );
    if (membersRes.rows.length < 3) {
      return NextResponse.json(
        { error: "В команде должно быть минимум 3 участника" },
        { status: 400 }
      );
    }

    const tourRes = await db.query('SELECT * FROM "Tournament" WHERE "slug" = $1', [slug]);
    if (tourRes.rows.length === 0) {
      return NextResponse.json({ error: "Турнир не найден" }, { status: 404 });
    }

    const exists = await db.query(
      'SELECT 1 FROM "TournamentRegistration" WHERE "tournamentId" = $1 AND "teamId" = $2',
      [tourRes.rows[0].id, teamId]
    );
    if (exists.rows.length > 0) {
      return NextResponse.json({ error: "Эта команда уже подала заявку" }, { status: 400 });
    }

    const reg = await db.query(
      `INSERT INTO "TournamentRegistration" ("tournamentId", "teamId", "group", "status")
       VALUES ($1, $2, $3, 'pending') RETURNING *`,
      [tourRes.rows[0].id, teamId, group]
    );

    const chatId = process.env.TELEGRAM_CHAT_ID!;
    const list = membersRes.rows
      .map((m: { gameNick: string; pubgId: string; tgUsername: string | null }, i: number) =>
        `${i + 1}. ${m.gameNick} (ID: ${m.pubgId}, TG: ${m.tgUsername || "-"})`
      )
      .join("\n");

    await sendTelegram(
      chatId,
      `🔥 Новая заявка на ${tourRes.rows[0].title}!\n🏆 Команда: ${teamRes.rows[0].name}\n👥 Группа: ${group}\n\n🎮 Состав:\n${list}`
    );

    return NextResponse.json({ registration: reg.rows[0] });
  } finally {
    await db.end();
  }
}

// GET — список заявок (только админ)
export async function GET(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId || !(await isAdmin(tgId))) {
    return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  }

  const db = await getDb();
  try {
    const res = await db.query(`
      SELECT r.id, r."group", r.status, r."createdAt",
             t.name AS "teamName", t.id AS "teamId",
             tr.title AS "tournamentTitle",
             (SELECT COUNT(*) FROM "TeamMember" tm WHERE tm."teamId" = t.id) AS "membersCount"
      FROM "TournamentRegistration" r
      JOIN "Team" t ON t.id = r."teamId"
      JOIN "Tournament" tr ON tr.id = r."tournamentId"
      ORDER BY r."createdAt" DESC
    `);
    return NextResponse.json({ registrations: res.rows });
  } finally {
    await db.end();
  }
}

// PUT — админ одобряет или отклоняет заявку { id, action: "approve"|"reject" }
export async function PUT(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId || !(await isAdmin(tgId))) {
    return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  }

  const { id, action } = await request.json();
  if (!id || !["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  const db = await getDb();
  try {
    const status = action === "approve" ? "approved" : "rejected";
    const res = await db.query(
      'UPDATE "TournamentRegistration" SET "status" = $1 WHERE "id" = $2 RETURNING *',
      [status, id]
    );
    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Заявка не найдена" }, { status: 404 });
    }

    const regRow = res.rows[0];
    const teamRow = await db.query('SELECT * FROM "Team" WHERE "id" = $1', [regRow.teamId]);
    if (teamRow.rows.length > 0 && teamRow.rows[0].ownerTelegramId) {
      const owner = teamRow.rows[0].ownerTelegramId;
      const text =
        action === "approve"
          ? `🎉 Ваша заявка на турнир (команда "${teamRow.rows[0].name}") ОДОБРЕНА!`
          : `😔 Ваша заявка на турнир (команда "${teamRow.rows[0].name}") ОТКЛОНЕНА.`;
      await sendTelegram(owner, text);
    }

    return NextResponse.json({ registration: regRow });
  } finally {
    await db.end();
  }
}