import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] p-4 text-center">
      <h1 className="text-5xl md:text-6xl font-extrabold mb-6 tracking-tight">
        Добро пожаловать в <span className="text-blue-500">ATERRA SPACE</span>
      </h1>
      <p className="text-xl text-zinc-400 mb-8 max-w-2xl">
        Официальный портал нашего клана. Здесь проходят регистрации на турниры, публикуется информация о составе и продается фирменный мерч.
      </p>
      <Link 
        href="/tournaments" 
        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg text-lg transition-all shadow-lg"
      >
        Перейти к турнирам
      </Link>
    </div>
  );
}