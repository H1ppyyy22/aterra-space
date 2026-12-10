export default function Sponsors() {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center py-20">
        <h1 className="text-4xl font-bold mb-6 text-white border-b border-zinc-800 pb-4">Наши Спонсоры</h1>
        <div className="bg-zinc-900 p-12 rounded-xl border border-zinc-800 shadow-2xl">
          <p className="text-xl text-zinc-400 mb-8">Мы благодарим наших партнеров за поддержку!</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Здесь будут логотипы спонсоров */}
            <div className="h-32 bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-600">Логотип 1</div>
            <div className="h-32 bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-600">Логотип 2</div>
            <div className="h-32 bg-zinc-800 rounded-lg flex items-center justify-center text-zinc-600">Логотип 3</div>
          </div>
        </div>
      </div>
    );
  }