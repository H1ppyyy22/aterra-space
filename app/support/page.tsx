export default function Support() {
    return (
      <div className="max-w-4xl mx-auto p-8 py-20 text-center">
        <h1 className="text-4xl font-bold mb-6 text-white border-b border-zinc-800 pb-4">Поддержка</h1>
        
        <div className="bg-zinc-900 p-12 rounded-xl border border-zinc-800 shadow-2xl flex flex-col items-center">
          <p className="text-xl text-zinc-300 mb-4 max-w-lg">
            Возникли вопросы по турнирам, регистрации или сотрудничеству? 
            Наша команда всегда готова помочь вам!
          </p>
          <p className="text-md text-zinc-500 mb-8">
            Обычно мы отвечаем в течение 15-30 минут.
          </p>
          
          {/* ССЫЛКА НА ВАШ ТЕЛЕГРАМ (ЗАМЕНИТЕ НА СВОЙ ЮЗЕРНЕЙМ) */}
          <a 
            href="https://t.me/notcry4me" 
            target="_blank" 
            rel="noopener noreferrer"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-10 rounded-xl text-lg transition-all flex items-center justify-center gap-3 w-full md:w-auto shadow-lg shadow-blue-900/50"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.832.942z"/>
            </svg>
            Написать в Telegram
          </a>
        </div>
      </div>
    );
  }