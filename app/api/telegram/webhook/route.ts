import { NextResponse } from "next/server";
import { Client } from "pg";

interface TeamRow {
  id: number;
  teamName: string;
  group: string;
}

interface UserData {
  teamName?: string;
  group?: string;
  player1?: string | null;
  id1?: string | null;
  tg1?: string | null;
  player2?: string | null;
  id2?: string | null;
  tg2?: string | null;
  player3?: string | null;
  id3?: string | null;
  tg3?: string | null;
  player4?: string | null;
  id4?: string | null;
  tg4?: string | null;
  player5?: string | null;
  id5?: string | null;
  tg5?: string | null;
  manager?: string | null;
}

async function getDb() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();
  return client;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const superAdminId = process.env.TELEGRAM_CHAT_ID;
    
    if (!body.message || !body.message.text) {
      return NextResponse.json({ ok: true });
    }

    const text = body.message.text.trim();
    const chatId = body.message.chat.id.toString();
    let replyText = "";

    const db = await getDb();

    const isSuperAdmin = chatId === superAdminId;
    const adminCheck = await db.query('SELECT * FROM "Admin" WHERE "telegramId" = $1', [chatId]);
    const isAdmin = isSuperAdmin || adminCheck.rows.length > 0;

    // 1. КОМАНДА /addadmin (доступна только главному админу)
    if (text.startsWith("/addadmin") && isSuperAdmin) {
      const parts = text.split(" ");
      if (parts.length > 1) {
        const newAdminId = parts[1].trim();
        await db.query('INSERT INTO "Admin" ("telegramId") VALUES ($1) ON CONFLICT DO NOTHING', [newAdminId]);
        replyText = `✅ Пользователь ${newAdminId} добавлен в админы.`;
      } else {
        replyText = "Формат: /addadmin 123456789";
      }
    }
    // 2. КОМАНДА /removeadmin (доступна только главному админу)
    else if (text.startsWith("/removeadmin") && isSuperAdmin) {
      const parts = text.split(" ");
      if (parts.length > 1) {
        const removeAdminId = parts[1].trim();
        if (removeAdminId === superAdminId) {
          replyText = "❌ Вы не можете снять права с самого себя (главного админа).";
        } else {
          const deleteRes = await db.query('DELETE FROM "Admin" WHERE "telegramId" = $1 RETURNING *', [removeAdminId]);
          if (deleteRes.rowCount && deleteRes.rowCount > 0) {
            replyText = `✅ Пользователь ${removeAdminId} лишен прав администратора.`;
          } else {
            replyText = `⚠️ Пользователь ${removeAdminId} не найден в списке админов.`;
          }
        }
      } else {
        replyText = "Формат: /removeadmin 123456789";
      }
    }
    // 3. КОМАНДА /teams (доступна только админам)
    else if (text === "/teams") {
      if (!isAdmin) {
        replyText = "⛔ У вас нет прав для просмотра этого списка.";
      } else {
        const res = await db.query('SELECT * FROM "Team" ORDER BY id ASC');
        const teams = res.rows as TeamRow[];
        if (teams.length === 0) {
          replyText = "Пока нет зарегистрированных команд.";
        } else {
          replyText = `📋 Зарегистрированные команды (${teams.length}):\n\n`;
          teams.forEach((t, i) => {
            replyText += `${i + 1}. ${t.teamName} (Группа ${t.group})\n`;
          });
        }
      }
    }
    // 4. КОМАНДА /schedule (доступна всем)
    else if (text === "/schedule") {
      replyText = `📅 Расписание турнира ATERRA TOUR:\n\n🕕 Группа A - 18:00 МСК\n🕘 Группа B - 21:00 МСК\n🕕 Группа C - 18:00 МСК\n🕘 Группа D - 21:00 МСК`;
    }
    // 5. КОМАНДА /start
    else if (text === "/start") {
      replyText = `👋 Привет! Я бот турнира ATERRA TOUR.\n\n`;
      if (isAdmin) replyText += `👑 Вы админ.\n/teams - Список команд\n/addadmin <ID> - Выдать права\n/removeadmin <ID> - Снять права\n\n`;
      replyText += `Доступные команды:\n/schedule - Расписание\n/register - Зарегистрировать команду\n/cancel - Отменить регистрацию`;
    }
    // 6. НАЧАЛО РЕГИСТРАЦИИ
    else if (text === "/register") {
      await db.query('INSERT INTO "UserState" ("telegramId", "state", "data") VALUES ($1, $2, $3) ON CONFLICT ("telegramId") DO UPDATE SET "state" = $2, "data" = $3', [chatId, "REG_TEAM_NAME", "{}"]);
      replyText = "📝 Шаг 1 из 7. Введите название вашей команды:\n(или напишите /cancel для отмены)";
    }
    // 7. ОБРАБОТКА ШАГОВ РЕГИСТРАЦИИ
    else {
      const stateRes = await db.query('SELECT * FROM "UserState" WHERE "telegramId" = $1', [chatId]);
      const userState = stateRes.rows[0];

      if (text === "/cancel" && userState) {
        await db.query('DELETE FROM "UserState" WHERE "telegramId" = $1', [chatId]);
        replyText = "❌ Регистрация отменена.";
      } 
      else if (userState) {
        const state = userState.state;
        const data = JSON.parse(userState.data) as UserData;

        if (state === "REG_TEAM_NAME") {
          data.teamName = text;
          await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', ["REG_GROUP", JSON.stringify(data), chatId]);
          replyText = "📝 Шаг 2 из 7. Введите группу (A, B, C или D):";
        } 
        else if (state === "REG_GROUP") {
          const grp = text.toUpperCase();
          if (!["A","B","C","D"].includes(grp)) {
            replyText = "Пожалуйста, введите только A, B, C или D:";
          } else {
            data.group = grp;
            await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', ["REG_PLAYER_1", JSON.stringify(data), chatId]);
            replyText = "📝 Шаг 3 из 7. Введите Игрока 1 (Капитан) в формате: `Ник | PUBG_ID | @telegram`\nПример: `Ezik | 12345678 | @ezik`";
          }
        }
        else if (state.startsWith("REG_PLAYER")) {
          const playerNum = parseInt(state.replace("REG_PLAYER_", ""));
          const isOptional = playerNum >= 4;

          if (text === "/skip" && isOptional) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const tempData = data as any; 
            tempData[`player${playerNum}`] = null;
            tempData[`id${playerNum}`] = null;
            tempData[`tg${playerNum}`] = null;
          } else {
            const parts = text.split("|").map((p: string) => p.trim());
            if (parts.length < 3) {
              replyText = "Неверный формат. Введите через вертикальную черту: `Ник | ID | @tg`";
              await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ chat_id: chatId, text: replyText, parse_mode: "Markdown" }),
              });
              await db.end();
              return NextResponse.json({ ok: true });
            }
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const tempData = data as any;
            tempData[`player${playerNum}`] = parts[0];
            tempData[`id${playerNum}`] = parts[1];
            tempData[`tg${playerNum}`] = parts[2];
          }

          if (playerNum < 5) {
            const nextState = `REG_PLAYER_${playerNum + 1}`;
            await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', [nextState, JSON.stringify(data), chatId]);
            const nextOptional = (playerNum + 1) >= 4 ? " (необязательно, введите /skip чтобы пропустить)" : "";
            replyText = `📝 Шаг ${playerNum + 3} из 7. Введите Игрока ${playerNum + 1}${nextOptional}:`;
          } else {
            await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', ["REG_MANAGER", JSON.stringify(data), chatId]);
            replyText = "📝 Шаг 7 из 7. Введите менеджера (или /skip):";
          }
        }
        else if (state === "REG_MANAGER") {
          data.manager = text === "/skip" ? null : text;
          
          await db.query(
            `INSERT INTO "Team" ("teamName", "group", "player1", "id1", "tg1", "player2", "id2", "tg2", "player3", "id3", "tg3", "player4", "id4", "tg4", "player5", "id5", "tg5", "manager") 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
            [
              data.teamName, data.group,
              data.player1, data.id1, data.tg1,
              data.player2 || null, data.id2 || null, data.tg2 || null,
              data.player3 || null, data.id3 || null, data.tg3 || null,
              data.player4 || null, data.id4 || null, data.tg4 || null,
              data.player5 || null, data.id5 || null, data.tg5 || null,
              data.manager || null
            ]
          );

          await db.query('DELETE FROM "UserState" WHERE "telegramId" = $1', [chatId]);
          replyText = `✅ Команда "${data.teamName}" (Группа ${data.group}) успешно зарегистрирована!`;
        }
      } else {
        replyText = "Неизвестная команда. Введите /start для списка команд.";
      }
    }

    await db.end();

    const tgResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: replyText, parse_mode: "Markdown" }),
    });

    if (!tgResponse.ok) {
      console.error("Ошибка отправки в Telegram API:", await tgResponse.text());
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Ошибка в Webhook:", error);
    return NextResponse.json({ ok: true }); 
  }
}