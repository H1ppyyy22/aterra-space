import { NextResponse } from "next/server";

const MAINTENANCE_HTML = `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>ATERRA SPACE — технические работы</title>
    <style>
      * { box-sizing: border-box; }
      html, body { height: 100%; margin: 0; }
      body {
        background: #09090b;
        color: #e4e4e7;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        text-align: center;
      }
      .wrap { max-width: 560px; }
      .logo { font-size: 28px; font-weight: 800; letter-spacing: .04em; margin-bottom: 28px; }
      .logo span { color: #3b82f6; }
      h1 { font-size: 32px; margin: 0 0 12px; font-weight: 800; }
      p { color: #a1a1aa; font-size: 17px; line-height: 1.55; margin: 0 0 20px; }
      .badge {
        display: inline-block;
        padding: 6px 14px;
        border-radius: 999px;
        background: rgba(59,130,246,.15);
        color: #60a5fa;
        font-size: 13px;
        font-weight: 600;
        letter-spacing: .03em;
        margin-bottom: 20px;
      }
      .footer { margin-top: 32px; font-size: 13px; color: #52525b; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="logo">ATERRA <span>SPACE</span></div>
      <div class="badge">ТЕХНИЧЕСКИЕ РАБОТЫ</div>
      <h1>Сервис временно недоступен</h1>
      <p>
        Мы уже работаем над восстановлением. Все данные сохранены — после
        окончания работ сайт и бот снова будут доступны.
      </p>
      <p>Пожалуйста, зайдите позже.</p>
      <div class="footer">No Mercy Required team · </div>
    </div>
  </body>
</html>`;

export function middleware() {
  if (process.env.MAINTENANCE_MODE !== "1") {
    return NextResponse.next();
  }

  return new NextResponse(MAINTENANCE_HTML, {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "retry-after": "3600",
    },
  });
}

export const config = {
  // Перехватываем всё, кроме статики Next.js и favicon — чтобы страница корректно отобразилась
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};