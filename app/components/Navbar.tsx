import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="bg-zinc-900 border-b border-zinc-800 text-zinc-300 sticky top-0 z-50 shadow-lg">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="text-xl font-bold text-white tracking-wider">
            ATERRA <span className="text-blue-500">SPACE</span>
          </Link>
          <div className="hidden md:flex space-x-5 text-sm">
            <Link href="/tournaments" className="hover:text-blue-400">Турниры</Link>
            <Link href="/streams" className="hover:text-blue-400">Стримы</Link>
            <Link href="/sponsors" className="hover:text-blue-400">Спонсоры</Link>
            <Link href="/projects" className="hover:text-blue-400">Проекты</Link>
            <Link href="/info" className="hover:text-blue-400">Информация</Link>
            <Link href="/profile" className="hover:text-blue-400">Профиль</Link>
            <Link href="/about" className="hover:text-blue-400">О нас</Link>
            <Link href="/support" className="hover:text-blue-400">Поддержка</Link>
          </div>
        </div>
      </div>
    </nav>
  );
}