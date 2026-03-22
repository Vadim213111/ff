import React, { useState } from 'react';
import { Package, CheckCircle, XCircle, RefreshCw, DollarSign, Clock, BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend,
  CartesianGrid
} from 'recharts';
import { auth } from '../firebase';

export default function Dashboard({ user, stats, refreshData, platform }: { user: any, stats: any, refreshData: () => void, platform: 'wb' | 'ozon' }) {
  const [syncing, setSyncing] = useState(false);
  const [syncingPrices, setSyncingPrices] = useState(false);
  const [message, setMessage] = useState('');

  const TARIFF_LIMITS: Record<string, number> = {
    "Начальный": 900,
    "СТАНДАРТ": 8000,
    "ПРО": 40000,
    "БИЗНЕС": 100000
  };

  const currentTariff = platform === 'wb' ? user?.tariff_wb : user?.tariff_ozon;
  const currentExpires = platform === 'wb' ? user?.subscription_expires_wb : user?.subscription_expires_ozon;
  const currentLastSync = platform === 'wb' ? user?.last_sync_wb : user?.last_sync_ozon;

  const limit = TARIFF_LIMITS[currentTariff] || 0;
  const usagePercent = limit > 0 ? Math.round((stats?.totalItems / limit) * 100) : 0;

  const stockData = [
    { name: 'В наличии', value: stats?.withStock || 0, color: '#10b981' },
    { name: 'Нет в наличии', value: stats?.outOfStock || 0, color: '#f43f5e' },
  ];

  const platformData = [
    { name: 'Всего', items: stats?.totalItems || 0, color: '#6366f1' },
    { name: 'В наличии', items: stats?.withStock || 0, color: '#10b981' },
  ];

  const themeColor = platform === 'wb' ? 'purple' : 'blue';
  const themeBg = platform === 'wb' ? 'bg-purple-600' : 'bg-blue-600';
  const themeText = platform === 'wb' ? 'text-purple-600' : 'text-blue-600';
  const themeHoverBg = platform === 'wb' ? 'hover:bg-purple-700' : 'hover:bg-blue-700';
  const themeLightBg = platform === 'wb' ? 'bg-purple-50' : 'bg-blue-50';
  const themeLightText = platform === 'wb' ? 'text-purple-600' : 'text-blue-600';
  const themeShadow = platform === 'wb' ? 'shadow-purple-200' : 'shadow-blue-200';

  const handleSyncStocks = async () => {
    if (!currentTariff || currentTariff === 'БЕСПЛАТНЫЙ') {
      setMessage(`Сначала активируйте тариф для ${platform === 'ozon' ? 'Ozon' : 'Wildberries'}`);
      return;
    }
    
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    setSyncing(true);
    setMessage('');
    try {
      const token = await currentUser.getIdToken();
      const endpoint = platform === 'ozon' ? '/api/sync/ozon/stocks' : '/api/sync/stocks';
      const res = await fetch(endpoint, { 
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      setMessage(data.message || 'Синхронизация завершена');
      refreshData();
    } catch (error) {
      setMessage('Ошибка синхронизации');
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncPrices = async () => {
    if (!currentTariff || currentTariff === 'БЕСПЛАТНЫЙ') {
      setMessage(`Сначала активируйте тариф для ${platform === 'ozon' ? 'Ozon' : 'Wildberries'}`);
      return;
    }
    
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    setSyncingPrices(true);
    setMessage('');
    try {
      const token = await currentUser.getIdToken();
      const endpoint = platform === 'ozon' ? '/api/sync/ozon/prices' : '/api/sync/prices';
      const res = await fetch(endpoint, { 
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      setMessage(data.message || 'Цены обновлены');
      refreshData();
    } catch (error) {
      setMessage('Ошибка обновления цен');
    } finally {
      setSyncingPrices(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900">Панель управления {platform === 'ozon' ? 'Ozon' : 'Wildberries'}</h2>
          <p className="text-neutral-500">Обзор состояния вашего склада и синхронизации</p>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={handleSyncStocks}
            disabled={syncing || syncingPrices}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-neutral-200 text-neutral-700 rounded-lg hover:bg-neutral-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={18} className={syncing ? "animate-spin" : ""} />
            Обновить остатки
          </button>
          <button 
            onClick={handleSyncPrices}
            disabled={syncing || syncingPrices}
            className={`flex items-center gap-2 px-4 py-2 ${themeBg} text-white rounded-lg ${themeHoverBg} transition-colors disabled:opacity-50`}
          >
            <DollarSign size={18} className={syncingPrices ? "animate-spin" : ""} />
            Обновить цены
          </button>
        </div>
      </div>

      {message && (
        <div className={`p-4 ${themeLightBg} ${themeLightText} rounded-lg border border-neutral-100`}>
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className={`p-3 ${themeLightBg} ${themeLightText} rounded-xl`}>
              <Package size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-500">Товаров {platform === 'ozon' ? 'Ozon' : 'WB'}</p>
              <p className="text-2xl font-bold text-neutral-900">{platform === 'ozon' ? (stats?.ozonItems || 0) : (stats?.wbItems || 0)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <CheckCircle size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-500">В наличии</p>
              <p className="text-2xl font-bold text-neutral-900">{stats?.withStock || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
              <XCircle size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-500">Нет в наличии</p>
              <p className="text-2xl font-bold text-neutral-900">{stats?.outOfStock || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-500">Последняя синхронизация</p>
              <p className="text-sm font-bold text-neutral-900 mt-1">
                {currentLastSync ? new Date(currentLastSync).toLocaleString() : 'Никогда'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <PieChartIcon size={20} className="text-neutral-400" />
            <h3 className="text-lg font-bold text-neutral-900">Наличие товаров</h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stockData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 size={20} className="text-neutral-400" />
            <h3 className="text-lg font-bold text-neutral-900">Статистика товаров</h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={platformData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="items" radius={[6, 6, 0, 0]}>
                  {platformData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
        <h3 className="text-lg font-bold text-neutral-900 mb-4">Использование тарифа</h3>
        
        <div className="flex justify-between text-sm mb-2">
          <span className="font-medium text-neutral-700">Загружено товаров</span>
          <span className="text-neutral-500">{stats?.totalItems || 0} / {limit > 0 ? limit : '∞'}</span>
        </div>
        
        <div className="w-full bg-neutral-100 rounded-full h-3 mb-2 overflow-hidden">
          <div 
            className={`h-3 rounded-full ${usagePercent > 90 ? 'bg-rose-500' : themeBg}`} 
            style={{ width: `${Math.min(usagePercent, 100)}%` }}
          ></div>
        </div>
        <p className="text-xs text-neutral-500 text-right">{usagePercent}% использовано</p>
      </div>
    </div>
  );
}

