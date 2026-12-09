import { NextResponse } from "next/server";
import { Client } from "pg";

// Описываем структуру данных, которую мы получаем из базы
interface TeamRow {
  id: number;
  teamName: string;
  group: string;
}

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

    let replyText = "";

    // Обработка команд
    if (text === "/start") {
      replyText = `👋 Привет! Я бот турнира ATERRA TOUR.\n\nДоступные команды:\n/teams - Список зарегистрированных команд\n/schedule - Расписание групп`;
    } 
    else if (text === "/teams") {
      // Прямой SQL-запрос вместо сломанного findMany
      const client = new Client({
        connectionString: process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
      });
      
      await client.connect();
      const res = await client.query('SELECT * FROM "Team" ORDER BY id ASC');
      await client.end();
      
      const teams = res.rows as TeamRow[];
      
      if (!teams || teams.length === 0) {
        replyText = "Пока нет зарегистрированных команд.";
      } else {
        replyText = `📋 Зарегистрированные команды (${teams.length}):\n\n`;
        teams.forEach((team, index) => {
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
    const tgResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: replyText }),
    });

    if (!tgResponse.ok) {
      const errorData = await tgResponse.text();
      console.error("Ошибка отправки в Telegram API:", errorData);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Ошибка в Webhook:", error);
    return NextResponse.json({ ok: true }); 
  }
}