import { NextResponse } from "next/server";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import fs from "fs";
import path from "path";

// Описываем тип данных для игрока, чтобы TypeScript не ругался
interface PlayerInput {
  name: string;
  id: string;
  tg: string;
}

export async function POST(request: Request) {
  try {
    // Указываем TypeScript, какие данные мы ждем в запросе
    const body = await request.json() as { 
      teamName: string; 
      group: string; 
      players: PlayerInput[]; 
      manager: string 
    };
    
    const { teamName, group, players, manager } = body;

    // 1. Читаем скомпилированный контракт
    const contractPath = path.join(process.cwd(), "prisma", "contract.json");
    const rawContract = JSON.parse(fs.readFileSync(contractPath, "utf-8"));

    // 2. Инициализируем клиент Prisma 8 (используем пулер для Vercel)
    const dbUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL!;
    
    const db = postgres({
      contract: contractFromJson(rawContract),
      url: dbUrl,
    });

    // 3. Сохраняем в базу данных (4 и 5 игроки могут быть null)
    const newTeam = await db.orm.public.Team.create({
      teamName,
      group,
      player1: players[0].name,
      id1: players[0].id,
      tg1: players[0].tg,
      
      player2: players[1].name,
      id2: players[1].id,
      tg2: players[1].tg,
      
      player3: players[2].name,
      id3: players[2].id,
      tg3: players[2].tg,
      
      player4: players[3]?.name || null,
      id4: players[3]?.id || null,
      tg4: players[3]?.tg || null,
      
      player5: players[4]?.name || null,
      id5: players[4]?.id || null,
      tg5: players[4]?.tg || null,
      
      manager: manager || null,
    });

    // 4. Отправляем уведомление в Telegram
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    // Формируем список игроков, пропуская пустые поля
    const playersList = players
      .filter((p: PlayerInput) => p.name && p.name.trim() !== "")
      .map((p: PlayerInput, i: number) => `${i + 1}. ${p.name} (ID: ${p.id}, TG: ${p.tg})`)
      .join('\n');

    const text = `🔥 Новая заявка на турнир ATERRA TOUR!\n\n` +
                 `🏆 Команда: ${teamName}\n` +
                 `👥 Группа: ${group}\n` +
                 `👤 Менеджер: ${manager || "не указан"}\n\n` +
                 `🎮 Состав:\n${playersList}`;

    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: text }),
      });
    } catch (tgError) {
      // Если Telegram недоступен, мы не "валим" регистрацию, 
      // так как данные уже сохранены в базу.
      console.error("Ошибка отправки в Telegram:", tgError);
    }

    return NextResponse.json({ success: true, team: newTeam });
  } catch (error) {
    console.error("Ошибка регистрации:", error);
    return NextResponse.json({ error: "Ошибка при регистрации" }, { status: 500 });
  }
}