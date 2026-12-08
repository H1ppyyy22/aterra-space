import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="bg-zinc-900 border-b border-zinc-800 text-zinc-300 sticky top-0 z-50 shadow-lg">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Логотип / Название сайта */}
          <Link href="/" className="text-xl font-bold text-white tracking-wider">
            ATERRA <span className="text-blue-500">SPACE</span>
          </Link>
          
          {/* Ссылки на вкладки */}
          <div className="hidden md:flex space-x-6">
            <Link href="/tournaments" className="hover:text-blue-400 transition-colors">
              Турниры
            </Link>
            <Link href="/clan" className="hover:text-blue-400 transition-colors">
              О клане
            </Link>
            <Link href="/ads" className="hover:text-blue-400 transition-colors">
              Реклама
            </Link>
            <Link href="/merch" className="hover:text-blue-400 transition-colors">
              Мерч
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}