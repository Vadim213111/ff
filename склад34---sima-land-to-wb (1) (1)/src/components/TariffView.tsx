import React, { useState } from 'react';
import { CreditCard, CheckCircle, AlertCircle, ShoppingBag, Zap } from 'lucide-react';
import { auth } from '../firebase';

export default function TariffView({ user, refreshData, platform: currentPlatform }: { user: any, refreshData: () => void, platform: 'wb' | 'ozon' }) {
  const [promoCode, setPromoCode] = useState('');
  const [platform, setPlatform] = useState<'wb' | 'ozon'>(currentPlatform);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    if (!promoCode) {
      setError('Введите промокод');
      return;
    }

    setLoading(true);
    setMessage('');
    setError('');

    try {
      const token = await currentUser.getIdToken();
      const res = await fetch('/api/promo/activate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ code: promoCode, platform }),
      });

      if (!res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errorData = await res.json();
          setError(errorData.error || `Ошибка сервера (${res.status})`);
        } else {
          const text = await res.text();
          setError(`Ошибка сервера (${res.status}): ${text.substring(0, 100)}...`);
        }
        return;
      }
      
      const data = await res.json();
      const platformName = data.platform === 'wb' ? 'Wildberries' : 'Ozon';
      setMessage(`Тариф ${data.tariff} для ${platformName} успешно активирован до ${new Date(data.expires_at).toLocaleDateString()}`);
      setPromoCode('');
      refreshData();
    } catch (err) {
      setError('Сетевая ошибка');
    } finally {
      setLoading(false);
    }
  };

  const tariffs = [
    {
      name: 'Начальный',
      price: '2 000 ₽',
      limit: '900 товаров',
      interval: 'каждые 6 часов',
      desc: 'Базовый тариф, платный'
    },
    {
      name: 'СТАНДАРТ',
      price: '6 000 ₽',
      limit: '8 000 товаров',
      interval: 'каждые 40 минут',
      desc: 'Оптимальный тариф для большинства пользователей',
      popular: true
    },
    {
      name: 'ПРО',
      price: '13 000 ₽',
      limit: '40 000 товаров',
      interval: 'каждые 20 минут',
      desc: 'Расширенный тариф с максимальными возможностями'
    },
    {
      name: 'БИЗНЕС',
      price: 'Индивидуально',
      limit: 'Безлимит',
      interval: 'каждые 10 минут',
      desc: 'Индивидуальный тариф с любым количеством товаров'
    }
  ];

  const themeBg = currentPlatform === 'wb' ? 'bg-purple-600' : 'bg-blue-600';
  const themeHoverBg = currentPlatform === 'wb' ? 'hover:bg-purple-700' : 'hover:bg-blue-700';
  const themeFocusRing = currentPlatform === 'wb' ? 'focus:ring-purple-500' : 'focus:ring-blue-500';
  const themeFocusBorder = currentPlatform === 'wb' ? 'focus:border-purple-500' : 'focus:border-blue-500';
  const themeText = currentPlatform === 'wb' ? 'text-purple-600' : 'text-blue-600';
  const themeShadow = currentPlatform === 'wb' ? 'shadow-purple-200' : 'shadow-blue-200';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-neutral-900">Тарифы</h2>
        <p className="text-neutral-500">Управление подпиской и активация промокодов. Тарифы действуют раздельно для каждой площадки.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* WB Status */}
        <div className={`bg-white p-6 rounded-2xl border ${currentPlatform === 'wb' ? 'border-purple-200 ring-1 ring-purple-100' : 'border-neutral-200'} shadow-sm`}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center">
              <ShoppingBag size={20} />
            </div>
            <div>
              <h3 className="font-bold text-neutral-900">Wildberries</h3>
              <p className="text-xs text-neutral-500 uppercase tracking-wider font-medium">Статус площадки</p>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-neutral-700">Тариф: <span className="font-bold text-purple-600">{user?.tariff_wb || 'БЕСПЛАТНЫЙ'}</span></p>
            {user?.subscription_expires_wb && (
              <p className="text-sm text-neutral-500">
                Действует до: <span className="font-medium text-neutral-900">{new Date(user.subscription_expires_wb).toLocaleDateString()}</span>
              </p>
            )}
          </div>
        </div>

        {/* Ozon Status */}
        <div className={`bg-white p-6 rounded-2xl border ${currentPlatform === 'ozon' ? 'border-blue-200 ring-1 ring-blue-100' : 'border-neutral-200'} shadow-sm`}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
              <Zap size={20} />
            </div>
            <div>
              <h3 className="font-bold text-neutral-900">Ozon</h3>
              <p className="text-xs text-neutral-500 uppercase tracking-wider font-medium">Статус площадки</p>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-neutral-700">Тариф: <span className="font-bold text-blue-600">{user?.tariff_ozon || 'БЕСПЛАТНЫЙ'}</span></p>
            {user?.subscription_expires_ozon && (
              <p className="text-sm text-neutral-500">
                Действует до: <span className="font-medium text-neutral-900">{new Date(user.subscription_expires_ozon).toLocaleDateString()}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-neutral-200 shadow-sm">
        <h3 className="text-lg font-bold text-neutral-900 mb-6">Активация промокода</h3>
        
        <form onSubmit={handleActivate} className="space-y-6">
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => setPlatform('wb')}
              className={`flex-1 py-3 px-4 rounded-xl border-2 transition-all flex items-center justify-center gap-2 font-bold ${
                platform === 'wb' 
                ? 'border-purple-600 bg-purple-50 text-purple-700' 
                : 'border-neutral-100 bg-neutral-50 text-neutral-500 hover:border-neutral-200'
              }`}
            >
              <ShoppingBag size={18} />
              Wildberries
            </button>
            <button
              type="button"
              onClick={() => setPlatform('ozon')}
              className={`flex-1 py-3 px-4 rounded-xl border-2 transition-all flex items-center justify-center gap-2 font-bold ${
                platform === 'ozon' 
                ? 'border-blue-600 bg-blue-50 text-blue-700' 
                : 'border-neutral-100 bg-neutral-50 text-neutral-500 hover:border-neutral-200'
              }`}
            >
              <Zap size={18} />
              Ozon
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="Введите промокод"
              className={`flex-1 px-6 py-3 border border-neutral-300 rounded-xl focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all uppercase font-mono text-lg tracking-widest`}
            />
            <button
              type="submit"
              disabled={loading || !promoCode}
              className={`px-8 py-3 ${themeBg} text-white font-bold rounded-xl ${themeHoverBg} transition-all disabled:opacity-50 whitespace-nowrap shadow-lg ${themeShadow}`}
            >
              {loading ? 'Активация...' : 'Активировать'}
            </button>
          </div>
        </form>

        {message && (
          <div className="mt-6 p-4 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 flex items-center gap-3">
            <CheckCircle size={20} />
            <span className="font-medium">{message}</span>
          </div>
        )}

        {error && (
          <div className="mt-6 p-4 bg-rose-50 text-rose-700 rounded-xl border border-rose-100 flex items-center gap-3">
            <AlertCircle size={20} />
            <span className="font-medium">{error}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {tariffs.map((t) => (
          <div 
            key={t.name} 
            className={`
              bg-white p-6 rounded-2xl border shadow-sm flex flex-col relative
              ${t.popular ? `border-${currentPlatform === 'wb' ? 'purple' : 'blue'}-500 ring-1 ring-${currentPlatform === 'wb' ? 'purple' : 'blue'}-500` : 'border-neutral-200'}
            `}
          >
            {t.popular && (
              <div className={`absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 ${currentPlatform === 'wb' ? 'bg-purple-500' : 'bg-blue-500'} text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider`}>
                Популярный
              </div>
            )}
            
            <h3 className="text-xl font-bold text-neutral-900 mb-2">{t.name}</h3>
            <div className={`text-2xl font-bold ${themeText} mb-4`}>{t.price}</div>
            
            <ul className="space-y-3 mb-6 flex-1">
              <li className="flex items-start gap-2 text-sm text-neutral-600">
                <CheckCircle size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                <span>Лимит: <strong>{t.limit}</strong></span>
              </li>
              <li className="flex items-start gap-2 text-sm text-neutral-600">
                <CheckCircle size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                <span>Синхронизация: <strong>{t.interval}</strong></span>
              </li>
              <li className="flex items-start gap-2 text-sm text-neutral-600">
                <CheckCircle size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                <span>{t.desc}</span>
              </li>
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
