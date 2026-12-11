import { NextResponse } from "next/server";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import fs from "fs";
import path from "path";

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

    const contractPath = path.join(process.cwd(), "prisma", "contract.json");
    const rawContract = JSON.parse(fs.readFileSync(contractPath, "utf-8"));
    const dbUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL!;
    
    const db = postgres({ contract: contractFromJson(rawContract), url: dbUrl });

    // СОХРАНЯЕМ СТАТУС pending И ID КАПИТАНА
    const newTeam = await db.orm.public.Team.create({
      teamName, group,
      player1: players[0].name, id1: players[0].id, tg1: players[0].tg,
      player2: players[1].name, id2: players[1].id, tg2: players[1].tg,
      player3: players[2].name, id3: players[2].id, tg3: players[2].tg,
      player4: players[3]?.name || null, id4: players[3]?.id || null, tg4: players[3]?.tg || null,
      player5: players[4]?.name || null, id5: players[4]?.id || null, tg5: players[4]?.tg || null,
      manager: manager || null,
      status: "pending",
      captainTgId: telegramId,
    });

    const chatId = process.env.TELEGRAM_CHAT_ID;
    const playersList = players.filter((p: PlayerInput) => p.name && p.name.trim() !== "").map((p: PlayerInput, i: number) => `${i + 1}. ${p.name} (ID: ${p.id}, TG: ${p.tg})`).join('\n');
    const text = `🔥 Новая заявка (Сайт)!\n\n🏆 Команда: ${teamName}\n👥 Группа: ${group}\n👤 Менеджер: ${manager || "не указан"}\n\n🎮 Состав:\n${playersList}\n\nСтатус: ⏳ На рассмотрении`;

    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: text }),
      });
    } catch (tgError) { console.error("Ошибка Telegram:", tgError); }

    return NextResponse.json({ success: true, team: newTeam });
  } catch (error) {
    console.error("Ошибка регистрации:", error);
    return NextResponse.json({ error: "Ошибка при регистрации" }, { status: 500 });
  }
}