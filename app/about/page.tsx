export default function About() {
    return (
      <div className="max-w-4xl mx-auto p-8 py-20">
        <h1 className="text-4xl font-bold mb-6 text-white text-center border-b border-zinc-800 pb-4">О нас</h1>
        <div className="bg-zinc-900 p-8 md:p-12 rounded-xl border border-zinc-800 shadow-2xl">
          <p className="text-lg leading-relaxed text-zinc-300 mb-6">
            <strong className="text-white">Aterra Space</strong> #описание
          </p>
          <p className="text-lg leading-relaxed text-zinc-300">
            #второй текст
          </p>
        </div>
      </div>
    );
  }