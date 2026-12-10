import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="bg-zinc-900 border-b border-zinc-800 text-zinc-300 sticky top-0 z-50 shadow-lg">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Логотип */}
          <Link href="/" className="text-xl font-bold text-white tracking-wider">
            ATERRA <span className="text-blue-500">SPACE</span>
          </Link>
          
          {/* Ссылки на вкладки */}
          <div className="hidden md:flex space-x-6">
            <Link href="/tournaments" className="hover:text-blue-400 transition-colors">
              Турниры
            </Link>
            <Link href="/streams" className="hover:text-blue-400 transition-colors">
              Стримы
            </Link>
            <Link href="/sponsors" className="hover:text-blue-400 transition-colors">
              Спонсоры
            </Link>
            <Link href="/projects" className="hover:text-blue-400 transition-colors">
              Проекты
            </Link>
            <Link href="/about" className="hover:text-blue-400 transition-colors">
              О нас
            </Link>
            <Link href="/support" className="hover:text-blue-400 transition-colors font-bold text-white">
              Поддержка
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}