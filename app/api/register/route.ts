import { NextResponse } from "next/server";
import { Client } from "pg"; // <-- Используем pg

const SPONSOR_CHANNELS = [
  { id: "@AterraTeam_Pubg", name: "Канал Aterra Team" },
  { id: "@ABLOM_PUBGYT", name: "Канал Twitch Ablom" },
  //{ id: "@atr_uc_bot", name: "UC bot" },
];

async function checkSubscription(userId: string, token: string) {
  for (const channel of SPONSOR_CHANNELS) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/getChatMember?chat_id=${channel.id}&user_id=${userId}`);
      const data = await res.json();
      if (!data.ok || ['left', 'kicked'].includes(data.result?.status)) {
        return { ok: false, channel: channel.name };
      }
    } catch (error) {
      return { ok: false, channel: channel.name };
    }
  }
  return { ok: true, channel: "" };
}

interface PlayerInput { name: string; id: string; tg: string; }

export async function POST(request: Request) {
  let client;
  try {
    const body = await request.json() as { 
      teamName: string; group: string; players: PlayerInput[]; manager: string; telegramId: string;
    };
    
    const { teamName, group, players, manager, telegramId } = body;

    if (!telegramId) {
      return NextResponse.json({ error: "Не указан Telegram ID капитана." }, { status: 400 });
    }

    // ПРОВЕРКА ПОДПИСКИ
    const token = process.env.TELEGRAM_BOT_TOKEN!;
    const { ok, channel } = await checkSubscription(telegramId, token);
    if (!ok) {
      return NextResponse.json({ error: `Вы не подписаны на канал: ${channel}. Подпишитесь и попробуйте снова.` }, { status: 400 });
    }

    // ПОДКЛЮЧАЕМСЯ НАПРЯМУЮ К БАЗЕ ЧЕРЕЗ PG
    const dbUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
    client = new Client({
      connectionString: dbUrl,
      ssl: { rejectUnauthorized: false }
    });
    await client.connect();

    // ПРЯМОЙ SQL-ЗАПРОС НА ДОБАВЛЕНИЕ
    const query = `
      INSERT INTO "Team" (
        "teamName", "group", 
        "player1", "id1", "tg1", 
        "player2", "id2", "tg2", 
        "player3", "id3", "tg3", 
        "player4", "id4", "tg4", 
        "player5", "id5", "tg5", 
        "manager", "status", "captainTgId"
      ) VALUES (
        $1, $2, 
        $3, $4, $5, 
        $6, $7, $8, 
        $9, $10, $11, 
        $12, $13, $14, 
        $15, $16, $17, 
        $18, 'pending', $19
      ) RETURNING id
    `;

    const values = [
      teamName, group,
      players[0].name, players[0].id, players[0].tg,
      players[1]?.name || null, players[1]?.id || null, players[1]?.tg || null,
      players[2]?.name || null, players[2]?.id || null, players[2]?.tg || null,
      players[3]?.name || null, players[3]?.id || null, players[3]?.tg || null,
      players[4]?.name || null, players[4]?.id || null, players[4]?.tg || null,
      manager || null, telegramId
    ];

    const res = await client.query(query, values);
    const newTeamId = res.rows[0].id;

    // ОТПРАВЛЯЕМ УВЕДОМЛЕНИЕ АДМИНУ В ТГ
    const chatId = process.env.TELEGRAM_CHAT_ID;
    const playersList = players.filter((p: PlayerInput) => p.name && p.name.trim() !== "").map((p: PlayerInput, i: number) => `${i + 1}. ${p.name} (ID: ${p.id}, TG: ${p.tg})`).join('\n');
    const text = `🔥 Новая заявка (Сайт)!\n\n🏆 Команда: ${teamName}\n👥 Группа: ${group}\n👤 Менеджер: ${manager || "не указан"}\n\n🎮 Состав:\n${playersList}\n\nСтатус: ⏳ На рассмотрении`;

    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: text }),
      });
    } catch (tgError) { console.error("Ошибка Telegram:", tgError); }

    return NextResponse.json({ success: true, teamId: newTeamId });
    
  } catch (error) {
    console.error("Ошибка регистрации:", error);
    return NextResponse.json({ error: "Ошибка при регистрации" }, { status: 500 });
  } finally {
    if (client) await client.end();
  }
}