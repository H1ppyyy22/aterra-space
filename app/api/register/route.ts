import { NextResponse } from "next/server";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import fs from "fs";
import path from "path";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { teamName, group, players, manager } = body;

    const contractPath = path.join(process.cwd(), "prisma", "contract.json");
    const rawContract = JSON.parse(fs.readFileSync(contractPath, "utf-8"));

    const dbUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL!;
    
    const db = postgres({
      contract: contractFromJson(rawContract),
      url: dbUrl,
    });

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
      
      // Если пусто, отправляем null
      player4: players[3].name || null,
      id4: players[3].id || null,
      tg4: players[3].tg || null,
      
      player5: players[4].name || null,
      id5: players[4].id || null,
      tg5: players[4].tg || null,
      
      manager: manager || null,
    });

    // Отправка в Telegram (раскомментируйте, если решите включить)
    /*
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    const playersList = players.filter((p: any) => p.name).map((p: any, i: number) => 
      `${i + 1}. ${p.name} (ID: ${p.id}, TG: ${p.tg})`
    ).join('\n');

    const text = `🔥 Новая заявка на турнир ATERRA TOUR!\n\n` +
                 `🏆 Команда: ${teamName}\n` +
                 `👥 Группа: ${group}\n` +
                 `👤 Менеджер: ${manager || "не указан"}\n\n` +
                 `🎮 Состав:\n${playersList}`;

    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: text }),
    });
    */

    return NextResponse.json({ success: true, team: newTeam });
  } catch (error) {
    console.error("Ошибка регистрации:", error);
    return NextResponse.json({ error: "Ошибка при регистрации" }, { status: 500 });
  }
}