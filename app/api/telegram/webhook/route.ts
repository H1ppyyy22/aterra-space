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

const RULES_TEXT = `Регламент:

Участие на наших турнирах означает согласие со всеми правилами и их изменениями.
- Каждый капитан/менеджер обязан донести все пункты регламента до каждого участника наших практических игр.
- Правила которые не прописаны в регламенте, но их использует администрация, являются приоритетными и не подлежат оспариванию.
- Незнание правил регламента не освобождает вас от ответственности!

Система банов и предупреждений:
Команда, нарушившая правила, прописанные ниже - получает бан:
- Отказ от слота во время игровой сессии.
- Пропуск игровой сессии(2х и более карт).
- Подтверждение слота, неявка на сессию.
Команды нарушившие неоднократно выше прописанные правила автоматически получают бан.
Не соблюдение правил регламента - на усмотрение администрации.

Запрещено:
- Посадка в чужой слот (-5 pts).
- Подбор дефибриллятора (саморес) (-5 pts)
- Использование дефибриллятора (саморес) (аннулирование всех pts за карту)
- Использование спасательного шара( -10 pts)
- Использование ракетниц (-10 pts).
- Тимминг (умышленное объедение с другими игроками/командами)  (-15 pts)

Отстранение от игр организации навсегда!:
- Использование эмулятора, сторонего ПО(читы) 
- Использование ошибок игры(баг).
- Передача сторонним лицам данных от игрового лобби 
- Неуважительное отношение, оскорбления личностей/религий/наций. 
- Так же запрещена тема политики, любая провокация связана с этим 

Команда и игроки:
- Команда должна состоять не менее, чем из 3-х участников. 
- Обязательное наличие 2/3, 3/4 (на до финальной стадии) клан-тегов, финал - 4/4. 
- К турнирам допускаются аккаунты от 35 игрового уровня.
- На случай вылета наблюдателя, каждая команда обязана сделать и скинуть свои результаты (скрином) в течении 20 минут. Если же окажется, что у вас нету скрина, pts за данную карту вам не засчитают.
- Если команда подозревает другую игровую команду в нарушениях правил, они должны предоставить доказательства! 
- Каждая команда обязана иметь видеозаписи продолжительностью минимум 3 минуты с голосами всех игроков на каждом матче и предоставить их по требованию организаторов, в случае возникновения каких-либо подозрений или спорных вопросов.
- Все матчи проводятся на сервере Европа.
- Продвинутое лобби.
Режим squad | TPP SQUAD.
1,2 х зона| 2х - лут | тимм-плеер.

На случай одинакового количества pts между командами, победитель определяется таким образом: wwcd | kills | points

✏️Система начисления pts:
1 place - 10 pts
2 place - 6 pts
3 place - 5 pts
4 place - 4 pts
5 place - 3 pts
6 place - 2 pts 
7-8 place - 1 pts
9 и более - 0 pts
1 kill - 1 pts
- соло/дуо игрокам pts не засчитываются.

Доступ к cap-chat будет предоставлен в 14:00-16:00 по московскому времени.
- Капитан/менеджер должен подтвердить или же отказаться  от слота до 17:00 (мск) в случае отсутствия этого действия - слот аннулируется.
- Время проведения матчей может меняться по техническим причинам, капитанов команд об этом будут оповещать в cap-chat.

📌Добавление дополнительного менеджера/капитана по примеру:
- +cap @tg скину/скинуть ссылку
- Айди публикуется за 7-10 мин до начала игр.
- Максимальная задержка 1-2 мин.
В связи с техническими проблемами, хост имеет право отказать вам в задержке на определенной карте (или картах).`;

interface TeamRow { id: number; teamName: string; group: string; player1: string; id1: string; tg1: string; player2: string | null; id2: string | null; tg2: string | null; player3: string | null; id3: string | null; tg3: string | null; player4: string | null; id4: string | null; tg4: string | null; player5: string | null; id5: string | null; tg5: string | null; manager: string | null; }
interface UserData { teamName?: string; group?: string; tournamentId?: string; player1?: string | null; id1?: string | null; tg1?: string | null; player2?: string | null; id2?: string | null; tg2?: string | null; player3?: string | null; id3?: string | null; tg3?: string | null; player4?: string | null; id4?: string | null; tg4?: string | null; player5?: string | null; id5?: string | null; tg5?: string | null; manager?: string | null; }
interface InlineKeyboardButton { text: string; url?: string; callback_data?: string; }
interface InlineKeyboardMarkup { inline_keyboard: InlineKeyboardButton[][]; }

async function getDb() {
  const client = new Client({ connectionString: process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();
  return client;
}

async function checkSubscription(userId: string, token: string) {
  const unsubscribed: string[] = [];
  for (const channel of SPONSOR_CHANNELS) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/getChatMember?chat_id=${channel.id}&user_id=${userId}`);
      const data = await res.json();
      if (!data.ok || ['left', 'kicked'].includes(data.result?.status)) unsubscribed.push(channel.name);
    } catch { unsubscribed.push(channel.name); }
  }
  return { allSubscribed: unsubscribed.length === 0, unsubscribed };
}

// ФУНКЦИЯ ДЛЯ ПОЛУЧЕНИЯ СПИСКА КОМАНД (ЗАЩИЩЕНА ОТ ОШИБОК)
async function getGroupView(grp: string, db: Client) {
  try {
    const res = await db.query('SELECT * FROM "Team" WHERE "group" = $1 ORDER BY id ASC', [grp]);
    const teams = res.rows as TeamRow[];
    
    let text = `📋 Команды в группе ${grp} (${teams.length}):\n\n`;
    
    if (teams.length === 0) {
      text += "Группа пуста.";
    } else {
      teams.forEach((t, i) => {
        text += `${i + 1}. ${t.teamName}\n`;
        text += `👤 Менеджер: ${t.manager || "нет"}\n`;
        text += `🎮 Состав:\n`;
        text += `1. ${t.player1} (ID: ${t.id1}, TG: ${t.tg1})\n`;
        if (t.player2) text += `2. ${t.player2} (ID: ${t.id2}, TG: ${t.tg2})\n`;
        if (t.player3) text += `3. ${t.player3} (ID: ${t.id3}, TG: ${t.tg3})\n`;
        if (t.player4) text += `4. ${t.player4} (ID: ${t.id4}, TG: ${t.tg4})\n`;
        if (t.player5) text += `5. ${t.player5} (ID: ${t.id5}, TG: ${t.tg5})\n`;
        text += `\n`;
      });
    }

    // Обрезка текста, если он превышает лимит Telegram (4000 символов)
    if (text.length > 4000) {
      text = text.substring(0, 3900) + "\n\n... (Список слишком длинный, показаны не все команды)";
    }

    const markup: InlineKeyboardMarkup = {
      inline_keyboard: [
        [{ text: `🗑 Очистить группу ${grp}`, callback_data: `admin_clear_${grp}` }],
        [{ text: "⬅️ Назад в админку", callback_data: "menu_admin" }]
      ]
    };

    return { text, markup };
  } catch (err) {
    console.error(`Ошибка при загрузке группы ${grp}:`, err);
    return {
      text: `❌ Ошибка при загрузке группы ${grp}. Возможно, база данных недоступна.`,
      markup: { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "menu_admin" }]] }
    };
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = process.env.TELEGRAM_BOT_TOKEN!;
    const superAdminId = process.env.TELEGRAM_CHAT_ID;
    const db = await getDb();

    // 1. ОБРАБОТКА ИНЛАЙН-КНОПОК
    if (body.callback_query) {
      const data = body.callback_query.data;
      const chatId = body.callback_query.message.chat.id.toString();
      const msgId = body.callback_query.message.message_id;
      const queryId = body.callback_query.id;
      
      const isSuperAdmin = chatId === superAdminId;
      const adminCheck = await db.query('SELECT * FROM "Admin" WHERE "telegramId" = $1', [chatId]);
      const isAdmin = isSuperAdmin || adminCheck.rows.length > 0;

      await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callback_query_id: queryId }) });

      let newText = "";
      let newMarkup: InlineKeyboardMarkup | undefined = undefined;

      if (data === "menu_main") {
        newText = `👋 Главное меню. Выберите действие:`;
        newMarkup = { inline_keyboard: [[{ text: "🏆 Выбрать турнир", callback_data: "menu_tournaments" }], ...(isAdmin ? [[{ text: "👑 Админ-панель", callback_data: "menu_admin" }]] : [])] };
      } 
      else if (data === "menu_tournaments") {
        newText = `🏆 Доступные турниры:\n\nВыберите турнир для просмотра информации и регистрации:`;
        newMarkup = { inline_keyboard: [[{ text: "ATERRA TOUR", callback_data: "tour_aterra" }], [{ text: "⬅️ Назад в меню", callback_data: "menu_main" }]] };
      }
      else if (data === "tour_aterra") {
        newText = `🏆 *ATERRA TOUR*\n\nПризовой фонд и правила внутри. Выберите действие:`;
        newMarkup = {
          inline_keyboard: [
            [{ text: "📅 Расписание", callback_data: "tour_aterra_schedule" }],
            [{ text: "📜 Регламент", callback_data: "tour_aterra_rules" }],
            [{ text: "📝 Подать заявку", callback_data: "tour_aterra_register" }],
            [{ text: "⬅️ Назад к турнирам", callback_data: "menu_tournaments" }]
          ]
        };
      }
      else if (data === "tour_aterra_schedule") {
        newText = `📅 Расписание турнира ATERRA TOUR:\n\n🕕 Группа A - 18:00 МСК\n🕘 Группа B - 21:00 МСК\n🕕 Группа C - 18:00 МСК\n🕘 Группа D - 21:00 МСК`;
        newMarkup = { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "tour_aterra" }]] };
      }
      else if (data === "tour_aterra_rules") {
        newText = `📜 *Регламент ATERRA TOUR:*\n\n${RULES_TEXT}`;
        newMarkup = { inline_keyboard: [[{ text: "⬅️ Назад", callback_data: "tour_aterra" }]] };
      }
      else if (data === "tour_aterra_register") {
        const initialData = JSON.stringify({ tournamentId: "aterra" });
        await db.query('INSERT INTO "UserState" ("telegramId", "state", "data") VALUES ($1, $2, $3) ON CONFLICT ("telegramId") DO UPDATE SET "state" = $2, "data" = $3', [chatId, "REG_TEAM_NAME", initialData]);
        newText = "📝 Шаг 1 из 7. Введите название вашей команды текстом:\n(или нажмите кнопку отмены)";
        newMarkup = { inline_keyboard: [[{ text: "❌ Отменить", callback_data: "menu_cancel" }]] };
      }
      else if (data.startsWith("group_")) {
        const grp = data.replace("group_", "");
        const stateRes = await db.query('SELECT * FROM "UserState" WHERE "telegramId" = $1', [chatId]);
        const userState = stateRes.rows[0];
        if (userState && userState.state === "REG_GROUP") {
          const userData = JSON.parse(userState.data);
          userData.group = grp;
          await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', ["REG_PLAYER_1", JSON.stringify(userData), chatId]);
          newText = `✅ Выбрана группа ${grp}.\n\n📝 Шаг 3 из 7. Введите Игрока 1 (Капитан) в формате:\n\`Ник | PUBG_ID | @telegram\`\nПример: \`Ezik | 12345678 | @ezik\``;
          newMarkup = { inline_keyboard: [[{ text: "❌ Отменить", callback_data: "menu_cancel" }]] };
        } else {
          newText = "❌ Ошибка сессии. Начните регистрацию заново.";
          newMarkup = { inline_keyboard: [[{ text: "⬅️ В меню", callback_data: "menu_main" }]] };
        }
      }
      else if (data === "skip_manager") {
        const stateRes = await db.query('SELECT * FROM "UserState" WHERE "telegramId" = $1', [chatId]);
        const userState = stateRes.rows[0];
        if (userState && userState.state === "REG_MANAGER") {
          const uData = JSON.parse(userState.data);
          uData.manager = null;
          await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', ["AWAITING_SUB_CHECK", JSON.stringify(uData), chatId]);
          const { allSubscribed, unsubscribed } = await checkSubscription(chatId, token);
          if (allSubscribed) {
            await db.query(
              `INSERT INTO "Team" ("teamName", "group", "player1", "id1", "tg1", "player2", "id2", "tg2", "player3", "id3", "tg3", "player4", "id4", "tg4", "player5", "id5", "tg5", "manager") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
              [uData.teamName, uData.group, uData.player1, uData.id1, uData.tg1, uData.player2 || null, uData.id2 || null, uData.tg2 || null, uData.player3 || null, uData.id3 || null, uData.tg3 || null, uData.player4 || null, uData.id4 || null, uData.tg4 || null, uData.player5 || null, uData.id5 || null, uData.tg5 || null, null]
            );
            await db.query('DELETE FROM "UserState" WHERE "telegramId" = $1', [chatId]);
            newText = `✅ Команда "${uData.teamName}" (Группа ${uData.group}) успешно зарегистрирована!`;
            newMarkup = { inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu_main" }]] };
          } else {
            newText = `❌ Для завершения регистрации подпишитесь на каналы:\n\n`;
            newMarkup = { inline_keyboard: [] };
            for (const channel of SPONSOR_CHANNELS) {
              if (unsubscribed.includes(channel.name)) {
                newText += `- ${channel.name}\n`;
                newMarkup.inline_keyboard.push([{ text: `📢 ${channel.name}`, url: `https://t.me/${channel.id.replace('@', '')}` }]);
              }
            }
            newMarkup.inline_keyboard.push([{ text: "✅ Я подписался", callback_data: "check_sub" }]);
          }
        } else {
          newText = "❌ Ошибка сессии. Начните заново.";
          newMarkup = { inline_keyboard: [[{ text: "⬅️ В меню", callback_data: "menu_main" }]] };
        }
      }
      else if (data === "menu_cancel") {
        await db.query('DELETE FROM "UserState" WHERE "telegramId" = $1', [chatId]);
        newText = "❌ Действие отменено.";
        newMarkup = { inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu_main" }]] };
      }
      else if (data === "check_sub") {
        const { allSubscribed, unsubscribed } = await checkSubscription(chatId, token);
        if (allSubscribed) {
          const stateRes = await db.query('SELECT * FROM "UserState" WHERE "telegramId" = $1', [chatId]);
          const userState = stateRes.rows[0];
          if (userState && userState.state === "AWAITING_SUB_CHECK") {
            const uData = JSON.parse(userState.data) as UserData;
            await db.query(
              `INSERT INTO "Team" ("teamName", "group", "player1", "id1", "tg1", "player2", "id2", "tg2", "player3", "id3", "tg3", "player4", "id4", "tg4", "player5", "id5", "tg5", "manager") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
              [uData.teamName, uData.group, uData.player1, uData.id1, uData.tg1, uData.player2 || null, uData.id2 || null, uData.tg2 || null, uData.player3 || null, uData.id3 || null, uData.tg3 || null, uData.player4 || null, uData.id4 || null, uData.tg4 || null, uData.player5 || null, uData.id5 || null, uData.tg5 || null, uData.manager || null]
            );
            await db.query('DELETE FROM "UserState" WHERE "telegramId" = $1', [chatId]);
            newText = `✅ Отлично! Вы подписались. Команда "${uData.teamName}" зарегистрирована!`;
            newMarkup = { inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu_main" }]] };
          }
        } else {
          await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callback_query_id: queryId, text: `Вы не подписались на:\n${unsubscribed.join(', ')}`, show_alert: true }) });
          await db.end();
          return NextResponse.json({ ok: true });
        }
      }
      else if (data === "menu_admin" && isAdmin) {
        newText = `👑 Админ-панель. Выберите группу:`;
        newMarkup = { inline_keyboard: [[{ text: "🅰️ Группа A", callback_data: "admin_group_A" }, { text: "🅱️ Группа B", callback_data: "admin_group_B" }], [{ text: "©️ Группа C", callback_data: "admin_group_C" }, { text: "🇩 Группа D", callback_data: "admin_group_D" }], [{ text: "⬅️ Назад в меню", callback_data: "menu_main" }]] };
      }
      else if (data.startsWith("admin_group_") && isAdmin) {
        const grp = data.replace("admin_group_", "");
        const view = await getGroupView(grp, db);
        newText = view.text;
        newMarkup = view.markup;
      }
      else if (data.startsWith("admin_clear_") && isAdmin) {
        const grp = data.replace("admin_clear_", "");
        await db.query('DELETE FROM "Team" WHERE "group" = $1', [grp]);
        await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callback_query_id: queryId, text: `Группа ${grp} очищена!`, show_alert: true }) });
        const view = await getGroupView(grp, db);
        newText = view.text;
        newMarkup = view.markup;
      }

      // Отправляем обновленное сообщение
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/editMessageText`, { 
          method: "POST", 
          headers: { "Content-Type": "application/json" }, 
          body: JSON.stringify({ chat_id: chatId, message_id: msgId, text: newText, reply_markup: newMarkup }) // Убрали parse_mode, чтобы не было ошибок с символами
        });
        if (!res.ok) {
          const err = await res.json();
          console.error("Ошибка Telegram API при editMessageText:", err);
          // Если это была ошибка из-за длины текста, попробуем отправить простое сообщение
          if (err.description && err.description.includes("message is too long")) {
             await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { 
              method: "POST", 
              headers: { "Content-Type": "application/json" }, 
              body: JSON.stringify({ chat_id: chatId, text: "Список команд слишком длинный для отображения в одном сообщении. Пожалуйста, используйте базу данных." }) 
            });
          }
        }
      } catch (e) {
        console.error("Критическая ошибка при отправке сообщения:", e);
      }

      await db.end();
      return NextResponse.json({ ok: true });
    }

    // 2. ОБРАБОТКА ТЕКСТОВЫХ СООБЩЕНИЙ
    if (!body.message || !body.message.text) {
      await db.end();
      return NextResponse.json({ ok: true });
    }

    const text = body.message.text.trim();
    const chatId = body.message.chat.id.toString();
    const isSuperAdmin = chatId === superAdminId;
    const adminCheck = await db.query('SELECT * FROM "Admin" WHERE "telegramId" = $1', [chatId]);
    const isAdmin = isSuperAdmin || adminCheck.rows.length > 0;
    let replyText = "";
    let replyMarkup: InlineKeyboardMarkup | undefined = undefined;

    if (text === "/start") {
      replyText = `👋 Привет! Я бот турниров ATERRA SPACE. Выберите действие:`;
      replyMarkup = { inline_keyboard: [[{ text: "🏆 Выбрать турнир", callback_data: "menu_tournaments" }], ...(isAdmin ? [[{ text: "👑 Админ-панель", callback_data: "menu_admin" }]] : [])] };
    }
    else {
      const stateRes = await db.query('SELECT * FROM "UserState" WHERE "telegramId" = $1', [chatId]);
      const userState = stateRes.rows[0];
      if (userState) {
        const state = userState.state;
        const uData = JSON.parse(userState.data) as UserData;

        if (state === "REG_TEAM_NAME") {
          uData.teamName = text;
          await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', ["REG_GROUP", JSON.stringify(uData), chatId]);
          replyText = `📝 Шаг 2 из 7. Выберите группу для участия:`;
          replyMarkup = { inline_keyboard: [[{ text: "Группа A (18:00)", callback_data: "group_A" }, { text: "Группа B (21:00)", callback_data: "group_B" }], [{ text: "Группа C (18:00)", callback_data: "group_C" }, { text: "Группа D (21:00)", callback_data: "group_D" }], [{ text: "❌ Отменить", callback_data: "menu_cancel" }]] };
        }
        else if (state.startsWith("REG_PLAYER")) {
          const playerNum = parseInt(state.replace("REG_PLAYER_", ""));
          const isOptional = playerNum >= 4;
          if (text === "/skip" && isOptional) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const tempData = uData as any; 
            tempData[`player${playerNum}`] = null; tempData[`id${playerNum}`] = null; tempData[`tg${playerNum}`] = null;
          } else {
            const parts = text.split("|").map((p: string) => p.trim());
            if (parts.length < 3) {
              replyText = "❌ Неверный формат. Введите через вертикальную черту: `Ник | ID | @tg`";
              await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: replyText, parse_mode: "Markdown" }) });
              await db.end(); return NextResponse.json({ ok: true });
            }
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const tempData = uData as any;
            tempData[`player${playerNum}`] = parts[0]; tempData[`id${playerNum}`] = parts[1]; tempData[`tg${playerNum}`] = parts[2];
          }
          if (playerNum < 5) {
            const nextState = `REG_PLAYER_${playerNum + 1}`;
            await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', [nextState, JSON.stringify(uData), chatId]);
            const nextOptional = (playerNum + 1) >= 4 ? " (необязательно, напишите /skip)" : "";
            replyText = `📝 Шаг ${playerNum + 3} из 7. Введите Игрока ${playerNum + 1}${nextOptional}:`;
            replyMarkup = { inline_keyboard: [[{ text: "❌ Отменить", callback_data: "menu_cancel" }]] };
          } else {
            await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', ["REG_MANAGER", JSON.stringify(uData), chatId]);
            replyText = "📝 Шаг 7 из 7. Введите менеджера (или пропустите этот шаг):";
            replyMarkup = { inline_keyboard: [[{ text: "⏭ Пропустить", callback_data: "skip_manager" }], [{ text: "❌ Отменить", callback_data: "menu_cancel" }]] };
          }
        }
        else if (state === "REG_MANAGER") {
          uData.manager = text === "/skip" ? null : text;
          await db.query('UPDATE "UserState" SET "state" = $1, "data" = $2 WHERE "telegramId" = $3', ["AWAITING_SUB_CHECK", JSON.stringify(uData), chatId]);
          const { allSubscribed, unsubscribed } = await checkSubscription(chatId, token);
          if (allSubscribed) {
            await db.query(
              `INSERT INTO "Team" ("teamName", "group", "player1", "id1", "tg1", "player2", "id2", "tg2", "player3", "id3", "tg3", "player4", "id4", "tg4", "player5", "id5", "tg5", "manager") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
              [uData.teamName, uData.group, uData.player1, uData.id1, uData.tg1, uData.player2 || null, uData.id2 || null, uData.tg2 || null, uData.player3 || null, uData.id3 || null, uData.tg3 || null, uData.player4 || null, uData.id4 || null, uData.tg4 || null, uData.player5 || null, uData.id5 || null, uData.tg5 || null, uData.manager || null]
            );
            await db.query('DELETE FROM "UserState" WHERE "telegramId" = $1', [chatId]);
            replyText = `✅ Команда "${uData.teamName}" (Группа ${uData.group}) успешно зарегистрирована!`;
            replyMarkup = { inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "menu_main" }]] };
          } else {
            replyText = `❌ Для завершения регистрации подпишитесь на каналы:\n\n`;
            replyMarkup = { inline_keyboard: [] };
            for (const channel of SPONSOR_CHANNELS) {
              if (unsubscribed.includes(channel.name)) {
                replyText += `- ${channel.name}\n`;
                replyMarkup.inline_keyboard.push([{ text: `📢 ${channel.name}`, url: `https://t.me/${channel.id.replace('@', '')}` }]);
              }
            }
            replyMarkup.inline_keyboard.push([{ text: "✅ Я подписался", callback_data: "check_sub" }]);
          }
        }
      } else {
        replyText = "Неизвестная команда. Нажмите /start для вызова меню.";
      }
    }

    await db.end();
    const payload: { chat_id: string; text: string; parse_mode?: string; reply_markup?: InlineKeyboardMarkup } = { chat_id: chatId, text: replyText };
    if (replyMarkup) payload.reply_markup = replyMarkup;
    
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Ошибка в Webhook:", error);
    return NextResponse.json({ ok: true }); 
  }
}