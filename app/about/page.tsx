export default function About() {
  return (
    <div className="max-w-4xl mx-auto p-8 py-20">
      <h1 className="text-4xl font-bold mb-6 text-white text-center border-b border-zinc-800 pb-4">
        О нас
      </h1>

      <div className="bg-zinc-900 p-8 md:p-12 rounded-xl border border-zinc-800 shadow-2xl space-y-6">
        <p className="text-lg leading-relaxed text-zinc-300">
          <strong className="text-white">Aterra Space</strong> — это не просто клан, это
          сообщество единомышленников, объединённых любовью к PUBG Mobile. Мы начинали как
          небольшая команда друзей, а сегодня организуем турниры, проводим яркие шоу и помогаем
          расти другим игрокам.
        </p>

        <p className="text-lg leading-relaxed text-zinc-300">
          Чтобы сделать нашу игру еще ярче и интереснее, мы регулярно организуем различные
          шоу-мероприятия. Это могут быть трансляции захватывающих сражений, юмористические
          стримы, конкурсы с ценными призами или даже тематические вечеринки. Наши шоу – это
          отличная возможность не только показать свои навыки, но и просто расслабиться,
          посмеяться и пообщаться с другими членами клана в неформальной обстановке.
        </p>
      </div>
    </div>
  );
}