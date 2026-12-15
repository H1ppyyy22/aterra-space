import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] p-4 text-center">
      <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold mb-6 tracking-tight">
        Добро пожаловать в <span className="text-blue-500">ATERRA SPACE</span>
      </h1>

      <p className="text-lg md:text-xl text-zinc-300 leading-relaxed mb-8 max-w-3xl">
        Мы рады приветствовать вас на странице нашего клана – ATERRA! Наш клан – это не просто
        объединение игроков, это сообщество единомышленников, где каждый находит свое место и
        чувствует себя частью чего-то большего. Мы гордимся тем, что создали атмосферу
        взаимопомощи, уважения и, конечно же, веселья.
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