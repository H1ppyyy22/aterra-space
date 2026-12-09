import { NextResponse } from "next/server";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import fs from "fs";
import path from "path";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = process.env.TELEGRAM_BOT_TOKEN;
    
    // Проверяем, что это текстовое сообщение
    if (!body.message || !body.message.text) {
      return NextResponse.json({ ok: true });
    }

    const text = body.message.text.trim();
    const chatId = body.message.chat.id;

    // Инициализируем базу данных
    const contractPath = path.join(process.cwd(), "prisma", "contract.json");
    const rawContract = JSON.parse(fs.readFileSync(contractPath, "utf-8"));
    const dbUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL!;
    
    const db = postgres({
      contract: contractFromJson(rawContract),
      url: dbUrl,
    });

    let replyText = "";

    // Обработка команд
    if (text === "/start") {
      replyText = `👋 Привет! Я бот турнира ATERRA TOUR.\n\nДоступные команды:\n/teams - Список зарегистрированных команд\n/schedule - Расписание групп`;
    } 
    else if (text === "/teams") {
      // Отключаем проверку ESLint на 'any' для следующей строки, 
      // так как в Prisma 8 есть баг с типизацией findMany
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const teams = await (db.orm.public.Team as any).findMany();
      
      if (!teams || teams.length === 0) {
        replyText = "Пока нет зарегистрированных команд.";
      } else {
        replyText = `📋 Зарегистрированные команды (${teams.length}):\n\n`;
        // Отключаем проверку ESLint на 'any' для следующей строки
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        teams.forEach((team: any, index: number) => {
          replyText += `${index + 1}. ${team.teamName} (Группа ${team.group})\n`;
        });
      }
    } 
    else if (text === "/schedule") {
      replyText = `📅 Расписание турнира ATERRA TOUR:\n\n` +
                  `🕕 Группа A - 18:00 МСК\n` +
                  `🕘 Группа B - 21:00 МСК\n` +
                  `🕕 Группа C - 18:00 МСК\n` +
                  `🕘 Группа D - 21:00 МСК`;
    } 
    else {
      replyText = "Неизвестная команда. Введите /start для списка доступных команд.";
    }

    // Отправляем ответ в Telegram
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: replyText }),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Ошибка в Webhook:", error);
    return NextResponse.json({ ok: true }); 
  }
}