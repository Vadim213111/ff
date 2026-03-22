import React, { useState, useEffect } from 'react';
import { Save, Key, Home, Percent, PackageOpen, RefreshCw, DollarSign } from 'lucide-react';
import { auth } from '../firebase';

export default function SettingsView({ user, refreshData, platform }: { user: any, refreshData: () => void, platform: 'wb' | 'ozon' }) {
  const [formData, setFormData] = useState({
    wb_api_key: '',
    warehouse_id: '',
    ozon_client_id: '',
    ozon_api_key: '',
    warehouse_id_ozon: '',
    markup_fix_wb: 20,
    markup_percent_wb: 2,
    purchase_price_type_wb: 'обычная',
    min_stock_wb: 10,
    auto_sync_enabled_wb: 1,
    markup_fix_ozon: 20,
    markup_percent_ozon: 2,
    purchase_price_type_ozon: 'обычная',
    min_stock_ozon: 10,
    auto_sync_enabled_ozon: 1
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) {
      setFormData({
        wb_api_key: user.wb_api_key || '',
        warehouse_id: user.warehouse_id || '',
        ozon_client_id: user.ozon_client_id || '',
        ozon_api_key: user.ozon_api_key || '',
        warehouse_id_ozon: user.warehouse_id_ozon || '',
        markup_fix_wb: user.markup_fix_wb || 20,
        markup_percent_wb: user.markup_percent_wb || 2,
        purchase_price_type_wb: user.purchase_price_type_wb || 'обычная',
        min_stock_wb: user.min_stock_wb || 10,
        auto_sync_enabled_wb: user.auto_sync_enabled_wb !== undefined ? user.auto_sync_enabled_wb : 1,
        markup_fix_ozon: user.markup_fix_ozon || 20,
        markup_percent_ozon: user.markup_percent_ozon || 2,
        purchase_price_type_ozon: user.purchase_price_type_ozon || 'обычная',
        min_stock_ozon: user.min_stock_ozon || 10,
        auto_sync_enabled_ozon: user.auto_sync_enabled_ozon !== undefined ? user.auto_sync_enabled_ozon : 1
      });
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value
    }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: checked ? 1 : 0
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    setSaving(true);
    setMessage('');
    
    try {
      const token = await currentUser.getIdToken();
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (res.ok) {
        setMessage('Настройки успешно сохранены');
        refreshData();
      } else {
        setMessage('Ошибка сохранения настроек');
      }
    } catch (error) {
      setMessage('Ошибка сети');
    } finally {
      setSaving(false);
    }
  };

  const isWb = platform === 'wb';
  const prefix = isWb ? 'wb' : 'ozon';
  const themeBg = isWb ? 'bg-purple-600' : 'bg-blue-600';
  const themeHoverBg = isWb ? 'hover:bg-purple-700' : 'hover:bg-blue-700';
  const themeFocusRing = isWb ? 'focus:ring-purple-500' : 'focus:ring-blue-500';
  const themeFocusBorder = isWb ? 'focus:border-purple-500' : 'focus:border-blue-500';
  const themeText = isWb ? 'text-purple-600' : 'text-blue-600';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-neutral-900">Настройки {isWb ? 'Wildberries' : 'Ozon'}</h2>
        <p className="text-neutral-500">Управление параметрами синхронизации и API для {isWb ? 'WB' : 'Ozon'}</p>
      </div>

      {message && (
        <div className="p-4 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-100">
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {isWb ? (
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-neutral-900 border-b border-neutral-100 pb-4">API и Склад Wildberries</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2 flex items-center gap-2">
                  <Key size={16} className="text-neutral-400" />
                  API-ключ Wildberries
                </label>
                <input
                  type="password"
                  name="wb_api_key"
                  value={formData.wb_api_key}
                  onChange={handleChange}
                  placeholder="Вставьте ваш API ключ"
                  className={`w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all`}
                />
                <p className="text-xs text-neutral-500 mt-1">
                  Ключ будет зашифрован перед сохранением в базу данных.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2 flex items-center gap-2">
                  <Home size={16} className="text-neutral-400" />
                  ID Склада WB
                </label>
                <input
                  type="text"
                  name="warehouse_id"
                  value={formData.warehouse_id}
                  onChange={handleChange}
                  placeholder="Например: 123456"
                  className={`w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all`}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-neutral-900 border-b border-neutral-100 pb-4">API и Склад Ozon</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2 flex items-center gap-2">
                  <Key size={16} className="text-neutral-400" />
                  Client ID Ozon
                </label>
                <input
                  type="text"
                  name="ozon_client_id"
                  value={formData.ozon_client_id}
                  onChange={handleChange}
                  placeholder="Вставьте ваш Client ID"
                  className={`w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all`}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2 flex items-center gap-2">
                  <Key size={16} className="text-neutral-400" />
                  API-ключ Ozon
                </label>
                <input
                  type="password"
                  name="ozon_api_key"
                  value={formData.ozon_api_key}
                  onChange={handleChange}
                  placeholder="Вставьте ваш API ключ"
                  className={`w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all`}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2 flex items-center gap-2">
                  <Home size={16} className="text-neutral-400" />
                  ID Склада Ozon
                </label>
                <input
                  type="text"
                  name="warehouse_id_ozon"
                  value={formData.warehouse_id_ozon}
                  onChange={handleChange}
                  placeholder="Например: 123456789"
                  className={`w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all`}
                />
              </div>
            </div>
          </div>
        )}

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-neutral-900 border-b border-neutral-100 pb-4">Ценообразование и Остатки ({isWb ? 'WB' : 'Ozon'})</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2 flex items-center gap-2">
                <DollarSign size={16} className="text-neutral-400" />
                Фиксированная наценка (руб.)
              </label>
              <input
                type="number"
                name={`markup_fix_${prefix}`}
                value={isWb ? formData.markup_fix_wb : formData.markup_fix_ozon}
                onChange={handleChange}
                min="0"
                className={`w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all`}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2 flex items-center gap-2">
                <Percent size={16} className="text-neutral-400" />
                Процентная наценка (%)
              </label>
              <input
                type="number"
                name={`markup_percent_${prefix}`}
                value={isWb ? formData.markup_percent_wb : formData.markup_percent_ozon}
                onChange={handleChange}
                min="0"
                className={`w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all`}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Тип закупочной цены
              </label>
              <select
                name={`purchase_price_type_${prefix}`}
                value={isWb ? formData.purchase_price_type_wb : formData.purchase_price_type_ozon}
                onChange={handleChange}
                className={`w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all bg-white`}
              >
                <option value="обычная">Обычная</option>
                <option value="оптовая">Оптовая</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2 flex items-center gap-2">
                <PackageOpen size={16} className="text-neutral-400" />
                Минимальный остаток
              </label>
              <input
                type="number"
                name={`min_stock_${prefix}`}
                value={isWb ? formData.min_stock_wb : formData.min_stock_ozon}
                onChange={handleChange}
                min="0"
                className={`w-full px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 ${themeFocusRing} ${themeFocusBorder} outline-none transition-all`}
              />
              <p className="text-xs text-neutral-500 mt-1">
                Если остаток меньше этого значения, на {isWb ? 'WB' : 'Ozon'} передается 0.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name={`auto_sync_enabled_${prefix}`}
              checked={isWb ? formData.auto_sync_enabled_wb === 1 : formData.auto_sync_enabled_ozon === 1}
              onChange={handleCheckboxChange}
              className={`w-5 h-5 ${themeText} rounded border-neutral-300 ${themeFocusRing}`}
            />
            <div>
              <span className="block text-sm font-medium text-neutral-900 flex items-center gap-2">
                <RefreshCw size={16} className="text-neutral-400" />
                Автоматическое обновление остатков ({isWb ? 'WB' : 'Ozon'})
              </span>
              <span className="block text-xs text-neutral-500 mt-1">
                Система будет автоматически обновлять остатки согласно расписанию вашего тарифа.
              </span>
            </div>
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className={`flex items-center gap-2 px-6 py-3 ${themeBg} text-white font-medium rounded-xl ${themeHoverBg} transition-colors disabled:opacity-50`}
          >
            <Save size={20} />
            {saving ? 'Сохранение...' : 'Сохранить настройки'}
          </button>
        </div>
      </form>
    </div>
  );
}
