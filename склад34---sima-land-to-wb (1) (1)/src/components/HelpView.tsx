import React from 'react';
import { HelpCircle, BookOpen, MessageCircle, ExternalLink } from 'lucide-react';

export default function HelpView({ platform }: { platform: 'wb' | 'ozon' }) {
  const themeBg = platform === 'wb' ? 'bg-purple-600' : 'bg-blue-600';
  const themeHoverBg = platform === 'wb' ? 'hover:bg-purple-700' : 'hover:bg-blue-700';
  const themeLightBg = platform === 'wb' ? 'bg-purple-50' : 'bg-blue-50';
  const themeLightText = platform === 'wb' ? 'text-purple-600' : 'text-blue-600';
  const themeLightBadgeBg = platform === 'wb' ? 'bg-purple-100' : 'bg-blue-100';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-neutral-900">Помощь и Инструкции</h2>
        <p className="text-neutral-500">Руководство по использованию сервиса СКЛАД34</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <div className={`p-2 ${themeLightBg} ${themeLightText} rounded-lg`}>
                <BookOpen size={20} />
              </div>
              <h3 className="text-lg font-bold text-neutral-900">Как начать работу</h3>
            </div>
            
            <div className="space-y-6">
              <section className="space-y-3">
                <h4 className={`font-bold ${themeLightText} flex items-center gap-2`}>
                  <span className={`w-6 h-6 rounded-full ${themeLightBadgeBg} flex items-center justify-center text-xs ${themeLightText}`}>1</span>
                  Настройка Wildberries (WB)
                </h4>
                <ul className="space-y-2 text-sm text-neutral-600 list-disc list-inside ml-4">
                  <li>Перейдите в <strong>ЛК WB Партнеры</strong> → Настройки → Доступ к API.</li>
                  <li>Создайте токен с правами: <span className="text-neutral-900 font-medium">«Контент»</span>, <span className="text-neutral-900 font-medium">«Маркетплейс»</span> и <span className="text-neutral-900 font-medium">«Цены и скидки»</span>.</li>
                  <li>Вставьте токен в раздел «Настройки» нашего сервиса.</li>
                  <li>В ЛК WB (Маркетплейс → Мои склады) скопируйте <strong>ID склада</strong> и укажите его в настройках.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <h4 className={`font-bold ${themeLightText} flex items-center gap-2`}>
                  <span className={`w-6 h-6 rounded-full ${themeLightBadgeBg} flex items-center justify-center text-xs ${themeLightText}`}>2</span>
                  Настройка Ozon
                </h4>
                <ul className="space-y-2 text-sm text-neutral-600 list-disc list-inside ml-4">
                  <li>Перейдите в <strong>ЛК Ozon Seller</strong> → Настройки → API ключи.</li>
                  <li>Скопируйте <strong>Client ID</strong> и создайте API-ключ (тип «Администратор»).</li>
                  <li>Вставьте эти данные в настройки СКЛАД34.</li>
                  <li>В разделе «Логистика» → «Склады» скопируйте <strong>ID склада</strong> (нажмите на настройки склада, ID будет в параметрах).</li>
                </ul>
              </section>

              <section className="space-y-3">
                <h4 className={`font-bold ${themeLightText} flex items-center gap-2`}>
                  <span className={`w-6 h-6 rounded-full ${themeLightBadgeBg} flex items-center justify-center text-xs ${themeLightText}`}>3</span>
                  Загрузка товаров
                </h4>
                <ul className="space-y-2 text-sm text-neutral-600 list-disc list-inside ml-4">
                  <li>Подготовьте Excel-файл с колонками: <code className={`bg-neutral-100 px-1 rounded ${themeLightText}`}>art</code> (артикул Sima-Land), <code className={`bg-neutral-100 px-1 rounded ${themeLightText}`}>barcode</code> (для WB) и <code className={`bg-neutral-100 px-1 rounded ${themeLightText}`}>offer_id</code> (для Ozon).</li>
                  <li>Загрузите файл в разделе «Файлы». Система автоматически свяжет ваши товары с данными Sima-Land.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <h4 className={`font-bold ${themeLightText} flex items-center gap-2`}>
                  <span className={`w-6 h-6 rounded-full ${themeLightBadgeBg} flex items-center justify-center text-xs ${themeLightText}`}>4</span>
                  Активация и Запуск
                </h4>
                <ul className="space-y-2 text-sm text-neutral-600 list-disc list-inside ml-4">
                  <li>Введите промокод в разделе «Тариф» для активации платных функций и автообновления.</li>
                  <li>Нажмите «Обновить остатки» на Дашборде для первой проверки связи.</li>
                </ul>
              </section>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-neutral-900">Частые вопросы (FAQ)</h3>
            
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-neutral-900">Как часто обновляются остатки?</h4>
                <p className="text-sm text-neutral-600 mt-1">
                  Интервал автообновления зависит от вашего тарифа: Начальный — каждые 6 часов, СТАНДАРТ — каждые 40 минут, ПРО — каждые 20 минут, БИЗНЕС — каждые 10 минут.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-neutral-900">Как рассчитывается итоговая цена?</h4>
                <p className="text-sm text-neutral-600 mt-1">
                  Цена берется из Sima-Land, к ней прибавляется ваша фиксированная наценка (например, на упаковку), а затем применяется процентная наценка. Также учитываются габариты товара.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-neutral-900">Что будет, если подписка закончится?</h4>
                <p className="text-sm text-neutral-600 mt-1">
                  Система автоматически обнулит остатки всех ваших товаров на маркетплейсах, чтобы избежать заказов, которые вы не сможете выполнить.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm flex flex-col items-center text-center">
            <div className={`w-16 h-16 ${themeLightBg} ${themeLightText} rounded-full flex items-center justify-center mb-4`}>
              <MessageCircle size={32} />
            </div>
            <h3 className="text-lg font-bold text-neutral-900 mb-2">Нужна помощь?</h3>
            <p className="text-sm text-neutral-500 mb-6">
              Если у вас возникли проблемы или вопросы, наша служба поддержки готова помочь.
            </p>
            <a 
              href="https://t.me/mpsklad34_support" 
              target="_blank" 
              rel="noreferrer"
              className={`w-full flex items-center justify-center gap-2 px-4 py-2 ${themeBg} text-white font-medium rounded-xl ${themeHoverBg} transition-colors`}
            >
              Написать в Telegram
              <ExternalLink size={16} />
            </a>
          </div>

          <div className={`bg-gradient-to-br ${platform === 'wb' ? 'from-purple-500 to-indigo-600' : 'from-blue-500 to-indigo-600'} p-6 rounded-2xl text-white shadow-sm`}>
            <h3 className="text-lg font-bold mb-2">Подробная инструкция</h3>
            <p className="text-white/80 text-sm mb-4">
              Полное руководство по настройке таблиц и работе с платформой доступно в нашем блоге.
            </p>
            <a 
              href="https://teletype.in/@mpsklad34/LgOMfjOOilW" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors backdrop-blur-sm"
            >
              Читать статью
              <ExternalLink size={16} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
