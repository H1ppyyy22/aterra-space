import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { SPONSOR_CHANNELS, checkSubscription, isAdmin, sendTelegram } from "@/lib/telegram";

const SITE = "https://aterra-space.vercel.app";
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;

type Btn = { text: string; url?: string; callback_data?: string };
type Markup = { inline_keyboard: Btn[][] };

type Update = {
  message?: {
    chat: { id: number };
    from?: { username?: string };
    text?: string;
  };
  callback_query?: {
    id: string;
    data?: string;
    message: { message_id: number; chat: { id: number } };
  };
};

type Db = Awaited<ReturnType<typeof getDb>>;

async function tgSend(chatId: number | string, text: string, markup?: Markup) {
  await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, reply_markup: markup }),
  });
}

async function tgEdit(chatId: number | string, messageId: number, text: string, markup?: Markup) {
  await fetch(`https://api.telegram.org/bot${TOKEN}/editMessageText`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, message_id: messageId, text, reply_markup: markup }),
  });
}

async function answerCb(id: string, text?: string, alert = false) {
  await fetch(`https://api.telegram.org/bot${TOKEN}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callback_query_id: id, text, show_alert: alert }),
  });
}

function mainMenu(admin: boolean): Markup {
  const rows: Btn[][] = [
    [{ text: "👤 Профиль", url: `${SITE}/profile` }],
    [{ text: "🏆 Турниры", url: `${SITE}/tournaments` }],
    [{ text: "📰 Информация", url: `${SITE}/info` }],
  ];
  if (admin) rows.push([{ text: "👑 Админ-панель", callback_data: "menu_admin" }]);
  return { inline_keyboard: rows };
}

function adminMenu(): Markup {
  return {
    inline_keyboard: [
      [{ text: "📥 Заявки на модерацию", callback_data: "admin_regs" }],
      [{ text: "📝 Опубликовать новость", callback_data: "news_new" }],
      [{ text: "⬅️ Назад", callback_data: "menu_main" }],
    ],
  };
}

async function upsertUser(db: Db, chatId: string, username?: string | null) {
  const admin = await isAdmin(chatId);
  await db.query(
    `INSERT INTO "User" ("telegramId","username","isAdmin","verified")
     VALUES ($1,$2,$3,TRUE)
     ON CONFLICT ("telegramId") DO UPDATE SET
       "username" = COALESCE(EXCLUDED."username", "User"."username"),
       "isAdmin"  = EXCLUDED."isAdmin",
       "verified" = TRUE`,
    [chatId, username || null, admin]
  );
}

async function subscriptionGate(chatId: string) {
  const { ok, unsubscribed } = await checkSubscription(chatId);
  if (ok) return { ok: true as const, markup: undefined as Markup | undefined };

  const rows: Btn[][] = SPONSOR_CHANNELS.filter((s) => unsubscribed.includes(s.name)).map((s) => [
    { text: `📢 ${s.name}`, url: `https://t.me/${s.id.replace("@", "")}` },
  ]);
  rows.push([{ text: "✅ Я подписался", callback_data: "check_sub" }]);
  return { ok: false as const, markup: { inline_keyboard: rows } as Markup };
}

// ============================================================
// GET — диагностика (какой бот привязан и куда идёт webhook)
// ============================================================
export async function GET() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return NextResponse.json({ error: "TELEGRAM_BOT_TOKEN не задан" });

  const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
  const me = await meRes.json();

  const whRes = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`);
  const wh = await whRes.json();

  return NextResponse.json({
    bot: {
      ok: me.ok,
      id: me.result?.id,
      username: me.result?.username,
      firstName: me.result?.first_name,
    },
    webhook: {
      ok: wh.ok,
      url: wh.result?.url,
      pending: wh.result?.pending_update_count,
      lastError: wh.result?.last_error_message,
    },
  });
}

// ============================================================
// POST — основной webhook
// ============================================================
export async function POST(request: Request) {
  const body = (await request.json()) as Update;
  const db = await getDb();

  try {
    // ---------- CALLBACK QUERY (нажатия кнопок) ----------
    if (body.callback_query) {
      const data = body.callback_query.data || "";
      const chatId = String(body.callback_query.message.chat.id);
      const msgId = body.callback_query.message.message_id;
      const qid = body.callback_query.id;
      const admin = await isAdmin(chatId);

      await answerCb(qid);

      if (data === "menu_main") {
        await tgEdit(chatId, msgId, "👋 Главное меню:", mainMenu(admin));
      }

      else if (data === "menu_admin") {
        if (!admin) await answerCb(qid, "Нет прав", true);
        else await tgEdit(chatId, msgId, "👑 Админ-панель:", adminMenu());
      }

      else if (data === "admin_regs") {
        if (!admin) {
          await answerCb(qid, "Нет прав", true);
        } else {
          const res = await db.query(
            `SELECT r.id, r."group", r."teamId", t.name AS "teamName"
             FROM "TournamentRegistration" r
             JOIN "Team" t ON t.id = r."teamId"
             WHERE r.status = 'pending'
             ORDER BY r.id
             LIMIT 1`
          );

          if (res.rows.length === 0) {
            await tgEdit(chatId, msgId, "✅ Все заявки рассмотрены.", adminMenu());
          } else {
            const row = res.rows[0] as {
              id: number;
              group: string;
              teamId: number;
              teamName: string;
            };
            const mem = await db.query(
              'SELECT * FROM "TeamMember" WHERE "teamId"=$1 ORDER BY id',
              [row.teamId]
            );
            const list = (
              mem.rows as Array<{ gameNick: string; pubgId: string; tgUsername: string | null }>
            )
              .map((m, i) => `${i + 1}. ${m.gameNick} (ID: ${m.pubgId}, TG: ${m.tgUsername || "-"})`)
              .join("\n");

            await tgEdit(
              chatId,
              msgId,
              `📥 Заявка #${row.id}\n🏆 ${row.teamName}\n👥 Группа ${row.group}\n\n🎮 Состав:\n${list}`,
              {
                inline_keyboard: [
                  [
                    { text: "✅ Принять", callback_data: `approve_${row.id}` },
                    { text: "❌ Отклонить", callback_data: `reject_${row.id}` },
                  ],
                  [{ text: "⬅️ Назад", callback_data: "menu_admin" }],
                ],
              }
            );
          }
        }
      }

      else if (data.startsWith("approve_") || data.startsWith("reject_")) {
        if (!admin) {
          await answerCb(qid, "Нет прав", true);
        } else {
          const isApprove = data.startsWith("approve_");
          const id = Number(data.replace(isApprove ? "approve_" : "reject_", ""));
          const status = isApprove ? "approved" : "rejected";

          const upd = await db.query(
            'UPDATE "TournamentRegistration" SET status=$1 WHERE id=$2 RETURNING "teamId"',
            [status, id]
          );

          if (upd.rows.length > 0) {
            const teamId = (upd.rows[0] as { teamId: number }).teamId;
            const team = await db.query('SELECT * FROM "Team" WHERE id=$1', [teamId]);
            if (team.rows.length > 0) {
              const t = team.rows[0] as { ownerTelegramId: string; name: string };
              if (t.ownerTelegramId) {
                await sendTelegram(
                  t.ownerTelegramId,
                  isApprove
                    ? `🎉 Ваша заявка (команда "${t.name}") ОДОБРЕНА!`
                    : `😔 Ваша заявка (команда "${t.name}") ОТКЛОНЕНА.`
                );
              }
            }
          }

          await tgEdit(
            chatId,
            msgId,
            "✅ Заявка обработана. Нажмите «Заявки», чтобы увидеть следующую.",
            adminMenu()
          );
        }
      }

      else if (data === "news_new") {
        if (!admin) {
          await answerCb(qid, "Нет прав", true);
        } else {
          await db.query(
            `INSERT INTO "UserState" ("telegramId","state","data")
             VALUES ($1,'NEWS_TITLE','{}')
             ON CONFLICT ("telegramId") DO UPDATE SET state='NEWS_TITLE', data='{}'`,
            [chatId]
          );
          await tgSend(chatId, "📝 Введите заголовок новости:");
        }
      }

      else if (data === "check_sub") {
        const gate = await subscriptionGate(chatId);
        if (gate.ok) {
          await upsertUser(db, chatId);
          await tgEdit(chatId, msgId, "✅ Подписка подтверждена. Главное меню:", mainMenu(admin));
        } else {
          await answerCb(qid, "Вы подписаны не на все каналы", true);
        }
      }

      return NextResponse.json({ ok: true });
    }

    // ---------- MESSAGE (текст) ----------
    if (!body.message || !body.message.text) {
      return NextResponse.json({ ok: true });
    }

    const chatId = String(body.message.chat.id);
    const username = body.message.from?.username || null;
    const text = body.message.text.trim();

    // Всегда сохраняем в BotUser (нужно для проверки при регистрации на сайте)
    await db.query(
      `INSERT INTO "BotUser" ("telegramId","username") VALUES ($1,$2)
       ON CONFLICT ("telegramId") DO UPDATE SET username = EXCLUDED.username`,
      [chatId, username]
    );

    const admin = await isAdmin(chatId);

    if (text === "/start") {
      const gate = await subscriptionGate(chatId);
      if (!gate.ok) {
        await tgSend(chatId, "Для регистрации подпишитесь на каналы спонсоров:", gate.markup);
        return NextResponse.json({ ok: true });
      }
      await upsertUser(db, chatId, username);
      await tgSend(chatId, "👋 Добро пожаловать! Главное меню:", mainMenu(admin));
      return NextResponse.json({ ok: true });
    }

    // Админ: пошаговая публикация новости
    const st = await db.query('SELECT * FROM "UserState" WHERE "telegramId"=$1', [chatId]);
    const state = st.rows[0] as { state: string; data: string } | undefined;

    if (admin && state) {
      if (state.state === "NEWS_TITLE") {
        await db.query(
          `UPDATE "UserState" SET state='NEWS_CONTENT', data=$2 WHERE "telegramId"=$1`,
          [chatId, JSON.stringify({ title: text })]
        );
        await tgSend(chatId, "📝 Введите текст новости:");
        return NextResponse.json({ ok: true });
      }

      if (state.state === "NEWS_CONTENT") {
        const parsed = JSON.parse(state.data) as { title?: string };
        const title = parsed.title || "Без названия";
        await db.query(
          'INSERT INTO "News" ("title","content","authorTelegramId") VALUES ($1,$2,$3)',
          [title, text, chatId]
        );
        await db.query('DELETE FROM "UserState" WHERE "telegramId"=$1', [chatId]);
        await tgSend(chatId, "✅ Новость опубликована на сайте.");
        return NextResponse.json({ ok: true });
      }
    }

    await tgSend(chatId, "Нажмите /start для меню.");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Ошибка в Webhook:", error);
    return NextResponse.json({ ok: true });
  } finally {
    await db.end();
  }
}