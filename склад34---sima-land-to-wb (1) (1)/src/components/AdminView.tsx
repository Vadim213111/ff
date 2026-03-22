import React, { useState, useEffect } from 'react';
import { Users, Package, Key, Activity, Plus, RefreshCw } from 'lucide-react';
import { auth } from '../firebase';

export default function AdminView({ platform }: { platform: 'wb' | 'ozon' }) {
  const [activeTab, setActiveTab] = useState('stats');
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [promos, setPromos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [newPromoTariff, setNewPromoTariff] = useState('СТАНДАРТ');
  const [newPromoPlatform, setNewPromoPlatform] = useState<'wb' | 'ozon'>('wb');
  const [newPromoDays, setNewPromoDays] = useState('30');
  const [generating, setGenerating] = useState(false);

  const [simalandApiKey, setSimalandApiKey] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();

      const headers = { 'Authorization': `Bearer ${token}` };

      const [statsRes, usersRes, promosRes, settingsRes] = await Promise.all([
        fetch('/api/admin/stats', { headers }),
        fetch('/api/admin/users', { headers }),
        fetch('/api/admin/promos', { headers }),
        fetch('/api/admin/settings', { headers })
      ]);

      if (!statsRes.ok || !usersRes.ok || !promosRes.ok || !settingsRes.ok) {
        console.error('Stats:', statsRes.status, await statsRes.text());
        console.error('Users:', usersRes.status, await usersRes.text());
        console.error('Promos:', promosRes.status, await promosRes.text());
        console.error('Settings:', settingsRes.status, await settingsRes.text());
        throw new Error('Ошибка загрузки данных админ-панели');
      }

      setStats(await statsRes.json());
      setUsers(await usersRes.json());
      setPromos(await promosRes.json());
      
      const settingsData = await settingsRes.json();
      setSimalandApiKey(settingsData.simalandApiKey || '');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleGeneratePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();

      const res = await fetch('/api/admin/promo', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          tariff: newPromoTariff, 
          days: parseInt(newPromoDays),
          platform: newPromoPlatform
        })
      });

      if (!res.ok) throw new Error('Ошибка генерации промокода');
      
      fetchAdminData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setTestResult(null);
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();

      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ simalandApiKey })
      });

      if (!res.ok) throw new Error('Ошибка сохранения настроек');
      
      alert('Настройки успешно сохранены');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestKey = async () => {
    setTestingKey(true);
    setTestResult(null);
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();

      const res = await fetch('/api/admin/test-simaland', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ simalandApiKey })
      });

      const data = await res.json();
      if (res.ok) {
        setTestResult({ success: true, message: 'API ключ действителен!' });
      } else {
        setTestResult({ success: false, message: data.error || 'Ошибка проверки ключа' });
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message });
    } finally {
      setTestingKey(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${platform === 'wb' ? 'border-purple-600' : 'border-blue-600'}`}></div>
      </div>
    );
  }

  const themeBg = platform === 'wb' ? 'bg-purple-600' : 'bg-blue-600';
  const themeHoverBg = platform === 'wb' ? 'hover:bg-purple-700' : 'hover:bg-blue-700';
  const themeText = platform === 'wb' ? 'text-purple-600' : 'text-blue-600';
  const themeBorder = platform === 'wb' ? 'border-purple-600' : 'border-blue-600';
  const themeFocusRing = platform === 'wb' ? 'focus:ring-purple-500' : 'focus:ring-blue-500';
  const themeFocusBorder = platform === 'wb' ? 'focus:border-purple-500' : 'focus:border-blue-500';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900">Админ-панель</h2>
          <p className="text-neutral-500">Управление пользователями и промокодами</p>
        </div>
        <button 
          onClick={fetchAdminData}
          className="p-2 text-neutral-500 hover:bg-neutral-100 rounded-lg transition-colors"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 rounded-lg border border-rose-100">
          {error}
        </div>
      )}

      <div className="flex gap-2 border-b border-neutral-200">
        <button
          onClick={() => setActiveTab('stats')}
          className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${activeTab === 'stats' ? `${themeBorder} ${themeText}` : 'border-transparent text-neutral-500 hover:text-neutral-700'}`}
        >
          Статистика
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${activeTab === 'users' ? `${themeBorder} ${themeText}` : 'border-transparent text-neutral-500 hover:text-neutral-700'}`}
        >
          Пользователи
        </button>
        <button
          onClick={() => setActiveTab('promos')}
          className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${activeTab === 'promos' ? `${themeBorder} ${themeText}` : 'border-transparent text-neutral-500 hover:text-neutral-700'}`}
        >
          Промокоды
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${activeTab === 'settings' ? `${themeBorder} ${themeText}` : 'border-transparent text-neutral-500 hover:text-neutral-700'}`}
        >
          Настройки
        </button>
      </div>

      {activeTab === 'stats' && stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Users size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-500">Пользователей</p>
              <p className="text-2xl font-bold text-neutral-900">{stats.totalUsers}</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Package size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-500">Всего товаров</p>
              <p className="text-2xl font-bold text-neutral-900">{stats.totalItems}</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Key size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-500">Активных промокодов</p>
              <p className="text-2xl font-bold text-neutral-900">{stats.activePromos}</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
              <Activity size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-500">Использовано промо</p>
              <p className="text-2xl font-bold text-neutral-900">{stats.usedPromos}</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200">
                  <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">Email</th>
                  <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">WB Тариф</th>
                  <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">Ozon Тариф</th>
                  <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">Товаров</th>
                  <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">Последняя синхр. (WB/Ozon)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {users.map((u, idx) => (
                  <tr key={idx} className="hover:bg-neutral-50 transition-colors">
                    <td className="p-4 text-sm text-neutral-900 font-medium">{u.email}</td>
                    <td className="p-4 text-sm">
                      <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                        u.tariff_wb === 'БИЗНЕС' ? 'bg-purple-100 text-purple-700' :
                        u.tariff_wb === 'ПРО' ? 'bg-purple-100 text-purple-700' :
                        u.tariff_wb === 'СТАНДАРТ' ? 'bg-blue-100 text-blue-700' :
                        u.tariff_wb === 'Начальный' ? 'bg-emerald-100 text-emerald-700' :
                        'bg-neutral-100 text-neutral-600'
                      }`}>
                        {u.tariff_wb || 'БЕСПЛАТНЫЙ'}
                      </span>
                    </td>
                    <td className="p-4 text-sm">
                      <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                        u.tariff_ozon === 'БИЗНЕС' ? 'bg-purple-100 text-purple-700' :
                        u.tariff_ozon === 'ПРО' ? 'bg-blue-100 text-blue-700' :
                        u.tariff_ozon === 'СТАНДАРТ' ? 'bg-blue-100 text-blue-700' :
                        u.tariff_ozon === 'Начальный' ? 'bg-emerald-100 text-emerald-700' :
                        'bg-neutral-100 text-neutral-600'
                      }`}>
                        {u.tariff_ozon || 'БЕСПЛАТНЫЙ'}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-neutral-600">{u.itemsCount}</td>
                    <td className="p-4 text-sm text-neutral-600">
                      <div className="flex flex-col gap-1">
                        <span>WB: {u.last_sync_wb ? new Date(u.last_sync_wb + 'Z').toLocaleString() : '-'}</span>
                        <span>OZ: {u.last_sync_ozon ? new Date(u.last_sync_ozon + 'Z').toLocaleString() : '-'}</span>
                      </div>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-neutral-500">Пользователей пока нет</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'promos' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
            <h3 className="text-lg font-bold text-neutral-900 mb-4">Создать промокод</h3>
            <form onSubmit={handleGeneratePromo} className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1 w-full">
                <label className="block text-sm font-medium text-neutral-700 mb-1">Площадка</label>
                <select 
                  value={newPromoPlatform}
                  onChange={(e) => setNewPromoPlatform(e.target.value as 'wb' | 'ozon')}
                  className={`w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none`}
                >
                  <option value="wb">Wildberries</option>
                  <option value="ozon">Ozon</option>
                </select>
              </div>
              <div className="flex-1 w-full">
                <label className="block text-sm font-medium text-neutral-700 mb-1">Тариф</label>
                <select 
                  value={newPromoTariff}
                  onChange={(e) => setNewPromoTariff(e.target.value)}
                  className={`w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none`}
                >
                  <option value="Начальный">Начальный</option>
                  <option value="СТАНДАРТ">СТАНДАРТ</option>
                  <option value="ПРО">ПРО</option>
                  <option value="БИЗНЕС">БИЗНЕС</option>
                </select>
              </div>
              <div className="flex-1 w-full">
                <label className="block text-sm font-medium text-neutral-700 mb-1">Дней действия</label>
                <input 
                  type="number" 
                  min="1"
                  value={newPromoDays}
                  onChange={(e) => setNewPromoDays(e.target.value)}
                  className={`w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none`}
                />
              </div>
              <button 
                type="submit"
                disabled={generating}
                className={`w-full md:w-auto px-6 py-2 ${themeBg} text-white font-medium rounded-lg ${themeHoverBg} transition-colors disabled:opacity-50 flex items-center justify-center gap-2`}
              >
                {generating ? <RefreshCw size={20} className="animate-spin" /> : <Plus size={20} />}
                Сгенерировать
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200">
                    <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">Код</th>
                    <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">Площадка</th>
                    <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">Тариф</th>
                    <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">Действует до</th>
                    <th className="p-4 text-xs font-medium text-neutral-500 uppercase tracking-wider">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {promos.map((p, idx) => (
                    <tr key={idx} className="hover:bg-neutral-50 transition-colors">
                      <td className="p-4 text-sm font-mono font-medium text-neutral-900">{p.code}</td>
                      <td className="p-4 text-sm">
                        <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                          p.platform === 'wb' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {p.platform === 'wb' ? 'WB' : 'Ozon'}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-neutral-600">{p.tariff}</td>
                      <td className="p-4 text-sm text-neutral-600">{new Date(p.expires_at).toLocaleString()}</td>
                      <td className="p-4 text-sm">
                        {p.is_used === 1 ? (
                          <span className="px-2 py-1 bg-rose-100 text-rose-700 rounded-md text-xs font-medium">Использован</span>
                        ) : (
                          <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-md text-xs font-medium">Активен</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {promos.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-neutral-500">Промокодов пока нет</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {activeTab === 'settings' && (
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm max-w-2xl">
          <h3 className="text-lg font-bold text-neutral-900 mb-6">Глобальные настройки</h3>
          <form onSubmit={handleSaveSettings} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Sima-Land API Key (общий для всех пользователей)
              </label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={simalandApiKey}
                  onChange={(e) => {
                    setSimalandApiKey(e.target.value);
                    setTestResult(null);
                  }}
                  placeholder="Введите API ключ Sima-Land"
                  className={`flex-1 px-4 py-2 border border-neutral-300 rounded-xl focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all`}
                />
                <button 
                  type="button"
                  onClick={handleTestKey}
                  disabled={testingKey || !simalandApiKey}
                  className="px-4 py-2 bg-neutral-100 text-neutral-700 font-medium rounded-xl hover:bg-neutral-200 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {testingKey ? <RefreshCw size={18} className="animate-spin" /> : null}
                  Проверить
                </button>
              </div>
              <p className="text-xs text-neutral-500 mt-2">
                Этот ключ используется для получения остатков и цен из Sima-Land для всех пользователей платформы.
              </p>
            </div>

            {testResult && (
              <div className={`p-4 rounded-xl border ${testResult.success ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-rose-50 border-rose-100 text-rose-700'}`}>
                {testResult.message}
              </div>
            )}

            <button 
              type="submit"
              disabled={savingSettings}
              className={`px-6 py-2 ${themeBg} text-white font-medium rounded-xl ${themeHoverBg} transition-colors disabled:opacity-50 flex items-center gap-2`}
            >
              {savingSettings ? <RefreshCw size={20} className="animate-spin" /> : null}
              Сохранить настройки
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
