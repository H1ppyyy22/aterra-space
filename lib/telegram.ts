import { getDb } from "./db";

export const SPONSOR_CHANNELS = [
  { id: "@AterraTeam_Pubg", name: "Канал Aterra Team" },
  { id: "@ABLOM_PUBGYT", name: "Канал Twitch Ablom" },
  { id: "@atr_uc_bot", name: "UC bot" },
];

export async function checkSubscription(userId: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN!;
  const unsubscribed: string[] = [];
  for (const ch of SPONSOR_CHANNELS) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${token}/getChatMember?chat_id=${ch.id}&user_id=${userId}`
      );
      const data = await res.json();
      if (!data.ok || ["left", "kicked"].includes(data.result?.status)) {
        unsubscribed.push(ch.name);
      }
    } catch {
      unsubscribed.push(ch.name);
    }
  }
  return { ok: unsubscribed.length === 0, unsubscribed };
}

export async function sendTelegram(chatId: string, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN!;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}

export async function isAdmin(tgId: string) {
  if (tgId === process.env.TELEGRAM_CHAT_ID) return true;
  const db = await getDb();
  try {
    const res = await db.query('SELECT 1 FROM "Admin" WHERE "telegramId" = $1', [tgId]);
    if (res.rows.length > 0) return true;
    const userRes = await db.query('SELECT "isAdmin" FROM "User" WHERE "telegramId" = $1', [tgId]);
    return userRes.rows[0]?.isAdmin === true;
  } finally {
    await db.end();
  }
}