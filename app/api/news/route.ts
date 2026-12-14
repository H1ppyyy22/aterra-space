import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdmin } from "@/lib/telegram";

export async function GET() {
  const db = await getDb();
  try {
    const res = await db.query(
      'SELECT * FROM "News" WHERE "isPublished"=TRUE ORDER BY "createdAt" DESC'
    );
    return NextResponse.json({ news: res.rows });
  } catch (e) {
    console.error("Ошибка /api/news GET:", e);
    return NextResponse.json({ news: [], error: "Ошибка загрузки" }, { status: 500 });
  } finally {
    await db.end();
  }
}

export async function POST(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  if (!(await isAdmin(tgId))) return NextResponse.json({ error: "Нет прав" }, { status: 403 });

  const { title, content } = await request.json();
  if (!title || !content) {
    return NextResponse.json({ error: "Заполните заголовок и текст" }, { status: 400 });
  }

  const db = await getDb();
  try {
    const res = await db.query(
      'INSERT INTO "News" ("title","content","authorTelegramId") VALUES ($1,$2,$3) RETURNING *',
      [title, content, tgId]
    );
    return NextResponse.json({ news: res.rows[0] });
  } catch (e) {
    console.error("Ошибка /api/news POST:", e);
    return NextResponse.json({ error: "Ошибка базы данных" }, { status: 500 });
  } finally {
    await db.end();
  }
}

export async function DELETE(request: Request) {
  const tgId = request.headers.get("x-telegram-id");
  if (!tgId || !(await isAdmin(tgId))) {
    return NextResponse.json({ error: "Нет прав" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Не указан id" }, { status: 400 });

  const db = await getDb();
  try {
    await db.query('DELETE FROM "News" WHERE "id"=$1', [id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Ошибка /api/news DELETE:", e);
    return NextResponse.json({ error: "Ошибка базы данных" }, { status: 500 });
  } finally {
    await db.end();
  }
}