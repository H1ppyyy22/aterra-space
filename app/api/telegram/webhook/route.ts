import { NextResponse } from "next/server";
import { Client } from "pg";

// ==========================================
// НАСТРОЙКИ КАНАЛОВ СПОНСОРОВ
// ==========================================
const SPONSOR_CHANNELS = [
  { id: "@AterraTeam_Pubg", name: "Канал Aterra Team" },
  //{ id: "@ABLOM_PUBGYT", name: "Канал Twitch Ablom" },
  //{ id: "@atr_uc_bot", name: "UC bot" },
];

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

interface InlineKeyboardButton {
  text: string;
  url?: string;
  callback_data?: string;
}

interface InlineKeyboardMarkup {
  inline_keyboard: InlineKeyboardButton[][];
}

async function getDb() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();
  return client;
}

// Функция проверки подписки на все каналы
async function checkSubscription(userId: string, token: string) {
  const unsubscribed: string[] = [];
  for (const channel of SPONSOR_CHANNELS) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/getChatMember?chat_id=${channel.id}&user_id=${userId}`);
      const data = await res.json();
      
      if (!data.ok) {
        // Если бот не админ в канале, Telegram выдаст ошибку. Логируем её.
        console.error(`Ошибка проверки канала ${channel.id}: Бот не является администратором или канал не найден. Детали:`, data);
        unsubscribed.push(channel.name);
      } else if (['left', 'kicked'].includes(data.result?.status)) {
        unsubscribed.push(channel.name);
      }
    } catch (error) {
      console.error(`Сетевая ошибка при проверке канала ${channel.id}:`, error);
      unsubscribed.push(channel.name); 
    }
  }
  return { allSubscribed: unsubscribed.length === 0, unsubscribed };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = process.env.TELEGRAM_BOT_TOKEN!;
    const superAdminId = process.env.TELEGRAM_CHAT_ID;
    
    const db = await getDb();

    // =====================================================================
    // 1. ОБРАБОТКА КНОПКИ "Я ПОДПИСАЛСЯ" (CALLBACK QUERY)
    // =====================================================================
    if (body.callback_query) {
      const callbackData = body.callback_query.data;
      const callbackChatId = body.callback_query.message.chat.id.toString();
      const callbackQueryId = body.callback_query.id;

      if (callbackData === "check_subscription") {
        const { allSubscribed, unsubscribed } = await checkSubscription(callbackChatId, token);

        if (allSubscribed) {
          const stateRes = await db.query('SELECT * FROM "UserState" WHERE "telegramId" = $1', [callbackChatId]);
          const userState = stateRes.rows[0];

          if (userState && userState.state === "AWAITING_SUB_CHECK") {
            const data = JSON.parse(userState.data) as UserData;

            await db.query(
              `INSERT INTO "Team" ("teamName", "group", "player1", "id1", "tg1", "player2", "id2", "tg2", "player3", "id3", "tg3", "player4", "id4", "tg4", "player5", "id5", "tg5", "manager") 
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
              [
                data.teamName, data.group, data.player1, data.id1, data.tg1,
                data.player2 || null, data.id2 || null, data.tg2 || null,
                data.player3 || null, data.id3 || null, data.tg3 || null,
                data.player4 || null, data.id4 || null, data.tg4 || null,
                data.player5 || null, data.id5 || null, data.tg5 || null,
                data.manager || null
              ]
            );

            await db.query('DELETE FROM "UserState" WHERE "telegramId" = $1', [callbackChatId]);

            await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: callbackChatId, message_id: body.callback_query.message.message_id })
            });

            await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: callbackChatId, text: `✅ Отлично! Вы подписались. Команда "${data.teamName}" (Группа ${data.group}) успешно зарегистрирована!` })
            });
          } else {
             await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ callback_query_id: callbackQueryId, text: "Ваша сессия регистрации устарела. Начните заново (/register).", show_alert: true })
            });
          }
        } else {
          await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              callback_query_id: callbackQueryId, 
              text: `Вы не подписались на:\n${unsubscribed.join(', ')}`, 
              show_alert: true 
            })
          });
        }
      }
      await db.end();
      return NextResponse.json({ ok: true });
    }

    // =====================================================================
    // 2. ОБРАБОТКА ОБЫЧНЫХ ТЕКСТОВЫХ СООБЩЕНИЙ
    // =====================================================================
    if (!body.message || !body.message.text) {
      await db.end();
      return NextResponse.json({ ok: true });
    }

    const text = body.message.text.trim();
    const chatId = body.message.chat.id.toString();
    let replyText = "";
    let replyMarkup: InlineKeyboardMarkup | undefined = undefined;

    const isSuperAdmin = chatId === superAdminId;
    const adminCheck = await db.query('SELECT * FROM "Admin" WHERE "telegramId" = $1', [chatId]);
    const isAdmin = isSuperAdmin || adminCheck.rows.length > 0;

    // --- АДМИНСКИЕ КОМАНДЫ ---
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
    else if (text.startsWith("/cleargroup") && isAdmin) {
      const parts = text.split(" ");
      if (parts.length > 1) {
        const grp = parts[1].toUpperCase();
        if (["A","B","C","D"].includes(grp)) {
          const deleteRes = await db.query('DELETE FROM "Team" WHERE "group" = $1', [grp]);
          replyText = `✅ Группа ${grp} очищена. Удалено команд: ${deleteRes.rowCount || 0}.`;
        } else {
          replyText = "Неверная группа. Доступны A, B, C, D.";
        }
      } else {
        replyText = "Формат: /cleargroup A";
      }
    }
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
    // --- ОБЩИЕ КОМАНДЫ ---
    else if (text === "/schedule") {
      replyText = `📅 Расписание турнира ATERRA TOUR:\n\n🕕 Группа A - 18:00 МСК\n🕘 Группа B - 21:00 МСК\n🕕 Группа C - 18:00 МСК\n🕘 Группа D - 21:00 МСК`;
    }
    else if (text === "/start") {
      replyText = `👋 Привет! Я бот турнира ATERRA TOUR.\n\n`;
      if (isAdmin) replyText += `👑 Вы админ.\n/teams - Список команд\n/addadmin <ID> - Выдать права\n/removeadmin <ID> - Снять права\n/cleargroup <A|B|C|D> - Очистить группу\n\n`;
      replyText += `Доступные команды:\n/schedule - Расписание\n/register - Зарегистрировать команду\n/cancel - Отменить регистрацию`;
    }
    else if (text === "/register") {
      try {
        await db.query('INSERT INTO "UserState" ("telegramId", "state", "data") VALUES ($1, $2, $3) ON CONFLICT ("telegramId") DO UPDATE SET "state" = $2, "data" = $3', [chatId, "REG_TEAM_NAME", "{}"]);
        replyText = "📝 Шаг 1 из 7. Введите название вашей команды:\n(или напишите /cancel для отмены)";
      } catch (dbError) {
        console.error("Ошибка при вставке UserState:", dbError);
        replyText = "⚠️ Ошибка базы данных. Убедитесь, что таблица UserState создана в Prisma Studio.";
      }
    }
    // --- ШАГИ РЕГИСТРАЦИИ ---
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
          
          await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', ["AWAITING_SUB_CHECK", JSON.stringify(data), chatId]);

          const { allSubscribed, unsubscribed } = await checkSubscription(chatId, token);

          if (allSubscribed) {
            await db.query(
              `INSERT INTO "Team" ("teamName", "group", "player1", "id1", "tg1", "player2", "id2", "tg2", "player3", "id3", "tg3", "player4", "id4", "tg4", "player5", "id5", "tg5", "manager") 
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
              [
                data.teamName, data.group, data.player1, data.id1, data.tg1,
                data.player2 || null, data.id2 || null, data.tg2 || null,
                data.player3 || null, data.id3 || null, data.tg3 || null,
                data.player4 || null, data.id4 || null, data.tg4 || null,
                data.player5 || null, data.id5 || null, data.tg5 || null,
                data.manager || null
              ]
            );
            await db.query('DELETE FROM "UserState" WHERE "telegramId" = $1', [chatId]);
            replyText = `✅ Команда "${data.teamName}" (Группа ${data.group}) успешно зарегистрирована!`;
          } else {
            replyText = `❌ Для завершения регистрации необходимо подписаться на наши каналы:\n\n`;
            replyMarkup = { inline_keyboard: [] };
            
            for (const channel of SPONSOR_CHANNELS) {
              if (unsubscribed.includes(channel.name)) {
                replyText += `- ${channel.name}\n`;
                replyMarkup.inline_keyboard.push([{ text: `📢 ${channel.name}`, url: `https://t.me/${channel.id.replace('@', '')}` }]);
              }
            }
            replyText += `\nПосле подписки нажмите кнопку ниже.`;
            replyMarkup.inline_keyboard.push([{ text: "✅ Я подписался", callback_data: "check_subscription" }]);
          }
        }
      } else {
        replyText = "Неизвестная команда. Введите /start для списка команд.";
      }
    }

    await db.end();

    const payload: { 
      chat_id: string; 
      text: string; 
      parse_mode: string; 
      reply_markup?: InlineKeyboardMarkup 
    } = { 
      chat_id: chatId, 
      text: replyText, 
      parse_mode: "Markdown" 
    };
    
    if (replyMarkup) payload.reply_markup = replyMarkup;

    const tgResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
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