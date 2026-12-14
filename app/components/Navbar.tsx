"use client";
import { useState } from "react";
import Link from "next/link";

const links = [
  { href: "/tournaments", label: "Турниры" },
  { href: "/streams", label: "Стримы" },
  { href: "/sponsors", label: "Спонсоры" },
  { href: "/projects", label: "Проекты" },
  { href: "/info", label: "Информация" },
  { href: "/about", label: "О нас" },
  { href: "/support", label: "Поддержка" },
];

function UserIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
    </svg>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="bg-zinc-900 border-b border-zinc-800 text-zinc-300 sticky top-0 z-50 shadow-lg">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link
            href="/"
            className="text-xl font-bold text-white tracking-wider"
            onClick={() => setOpen(false)}
          >
            ATERRA <span className="text-blue-500">SPACE</span>
          </Link>

          <div className="flex items-center gap-2">
            {/* Десктопные ссылки */}
            <div className="hidden md:flex items-center space-x-5 text-sm mr-2">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-blue-400">
                  {l.label}
                </Link>
              ))}
            </div>

            {/* Иконка профиля — всегда справа */}
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              aria-label="Профиль"
              title="Профиль"
              className="p-2 rounded-full text-zinc-200 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <UserIcon />
            </Link>

            {/* Гамбургер (только мобильные) */}
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="md:hidden p-2 rounded text-zinc-200 hover:text-white hover:bg-zinc-800 transition-colors"
              aria-label="Меню"
              aria-expanded={open}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {open ? (
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                ) : (
                  <>
                    <path d="M4 7h16" strokeLinecap="round" />
                    <path d="M4 12h16" strokeLinecap="round" />
                    <path d="M4 17h16" strokeLinecap="round" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Мобильное меню */}
      {open && (
        <div className="md:hidden bg-zinc-900 border-t border-zinc-800">
          <div className="max-w-6xl mx-auto px-4 py-2 flex flex-col">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="py-2.5 text-base text-zinc-200 hover:text-blue-400 border-b border-zinc-800 last:border-b-0"
              >
                {l.label}
              </Link>
            ))}
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="py-2.5 text-base text-zinc-200 hover:text-blue-400"
            >
              Профиль
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}