import Link from "next/link";

export default function Tournaments() {
  return (
    <div className="max-w-5xl mx-auto py-12 px-4">
      <h1 className="text-4xl font-bold mb-8 text-center text-white">Турниры</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Карточка турнира */}
        <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden shadow-xl hover:border-blue-500 transition-colors">
          <div className="h-32 bg-zinc-800 flex items-center justify-center">
            <span className="text-2xl font-bold text-zinc-600">Banner Placeholder</span>
          </div>
          <div className="p-6">
            <h2 className="text-2xl font-bold text-white mb-2">ATERRA TOUR</h2>
            <p className="text-zinc-400 mb-6">
              Первый официальный турнир от клана Aterra Space. Призовой фонд и правила внутри.
            </p>
            <Link 
              href="/tournaments/aterra-tour"
              className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg transition-colors"
            >
              Подробнее / Регистрация
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}