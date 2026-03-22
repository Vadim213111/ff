import React, { useState, useEffect } from 'react';
import { Package, Search, ExternalLink, AlertCircle, Filter, Trash2, Power, PowerOff, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { auth } from '../firebase';

export default function ItemsView({ platform }: { platform: 'wb' | 'ozon' }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 50;
  
  // Filters
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive' | 'stock' | 'nostock'>('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minStock, setMinStock] = useState('');
  const [maxStock, setMaxStock] = useState('');

  const [deletingArt, setDeletingArt] = useState<string | null>(null);

  const fetchItems = async () => {
    const user = auth.currentUser;
    if (!user) return;

    setLoading(true);
    try {
      const token = await user.getIdToken();
      const params = new URLSearchParams({
        platform,
        page: String(page),
        limit: String(limit),
        search: debouncedSearch,
        filter: filterActive,
        minPrice,
        maxPrice,
        minStock,
        maxStock
      });

      const res = await fetch(`/api/items?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errorData = await res.json();
          throw new Error(errorData.error || `Ошибка сервера (${res.status})`);
        } else {
          const text = await res.text();
          throw new Error(`Ошибка сервера (${res.status}): ${text.substring(0, 100)}...`);
        }
      }
      
      const data = await res.json();
      setItems(data.items || []);
      setTotalPages(data.totalPages || 1);
      setTotalItems(data.total || 0);
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // Reset to first page on search
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchItems();
  }, [platform, page, debouncedSearch, filterActive, minPrice, maxPrice, minStock, maxStock]);

  const toggleItem = async (art: string) => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/items/${art}/toggle`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        setItems(prev => prev.map(item => 
          String(item.art) === String(art) ? { ...item, is_active: item.is_active === 1 ? 0 : 1 } : item
        ));
      }
    } catch (error) {
      console.error('Error toggling item:', error);
    }
  };

  const deleteItem = async (art: string) => {
    if (deletingArt !== art) {
      setDeletingArt(art);
      setTimeout(() => setDeletingArt(null), 3000);
      return;
    }
    
    const user = auth.currentUser;
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/items/${art}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        setItems(prev => prev.filter(item => String(item.art) !== String(art)));
        setDeletingArt(null);
      }
    } catch (error) {
      console.error('Error deleting item:', error);
    }
  };

  const syncData = async () => {
    const user = auth.currentUser;
    if (!user) return;

    setSyncing(true);
    try {
      const token = await user.getIdToken();
      const stockUrl = platform === 'ozon' ? '/api/sync/ozon/stocks' : '/api/sync/stocks';
      const priceUrl = platform === 'ozon' ? '/api/sync/ozon/prices' : '/api/sync/prices';

      // Trigger stock sync first
      await fetch(stockUrl, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      // Then price sync
      await fetch(priceUrl, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      await fetchItems();
      setSyncMessage('Данные успешно обновлены');
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (error: any) {
      console.error('Error syncing data:', error);
      setSyncMessage(`Ошибка: ${error.message}`);
      setTimeout(() => setSyncMessage(''), 5000);
    } finally {
      setSyncing(false);
    }
  };

  const filteredItems = items.filter(item => {
    const art = item.art ? String(item.art).toLowerCase() : '';
    const barcode = item.barcode ? String(item.barcode) : '';
    const offerId = item.offer_id ? String(item.offer_id).toLowerCase() : '';
    const searchTerm = search.toLowerCase();
    
    const matchesSearch = art.includes(searchTerm) || 
                         barcode.includes(searchTerm) || 
                         offerId.includes(searchTerm);
    
    const matchesActive = filterActive === 'all' || 
                         (filterActive === 'active' && item.is_active === 1) ||
                         (filterActive === 'inactive' && item.is_active === 0);
    
    const price = item.sima_price || 0;
    const matchesPrice = (!minPrice || price >= parseFloat(minPrice)) &&
                        (!maxPrice || price <= parseFloat(maxPrice));
    
    const stock = item.sima_stock || 0;
    const matchesStock = (!minStock || stock >= parseInt(minStock)) &&
                        (!maxStock || stock <= parseInt(maxStock));

    return matchesSearch && matchesActive && matchesPrice && matchesStock;
  });

  const themeBg = platform === 'wb' ? 'bg-purple-600' : 'bg-blue-600';
  const themeHoverBg = platform === 'wb' ? 'hover:bg-purple-700' : 'hover:bg-blue-700';
  const themeFocusRing = platform === 'wb' ? 'focus:ring-purple-500' : 'focus:ring-blue-500';
  const themeText = platform === 'wb' ? 'text-purple-600' : 'text-blue-600';
  const themeLightBg = platform === 'wb' ? 'bg-purple-50' : 'bg-blue-50';
  const themeLightBorder = platform === 'wb' ? 'border-purple-200' : 'border-blue-200';
  const themeLightText = platform === 'wb' ? 'text-purple-600' : 'text-blue-600';
  const themeBorder = platform === 'wb' ? 'border-purple-600' : 'border-blue-600';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900">Товары {platform === 'ozon' ? 'Ozon' : 'Wildberries'}</h2>
          <p className="text-neutral-500">Список связанных товаров и их текущие остатки</p>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={syncData}
            disabled={syncing}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-50`}
          >
            <RefreshCw size={18} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Синхронизация...' : 'Обновить данные'}
          </button>
          
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
              showFilters ? `${themeLightBg} ${themeLightBorder} ${themeLightText}` : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
            }`}
          >
            <Filter size={18} />
            Фильтры
            {showFilters ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
            <input
              type="text"
              placeholder="Поиск по артикулу..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`pl-10 pr-4 py-2 bg-white border border-neutral-200 rounded-lg focus:ring-2 ${themeFocusRing} outline-none w-full md:w-64`}
            />
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-6 animate-in fade-in slide-in-from-top-2">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-neutral-500 uppercase">Синхронизация</label>
            <select 
              value={filterActive}
              onChange={(e) => setFilterActive(e.target.value as any)}
              className={`w-full p-2 bg-neutral-50 border border-neutral-200 rounded-lg outline-none focus:ring-2 ${themeFocusRing}`}
            >
              <option value="all">Все</option>
              <option value="active">Активные</option>
              <option value="inactive">Отключенные</option>
              <option value="stock">В наличии</option>
              <option value="nostock">Нет в наличии</option>
            </select>
          </div>
          
          <div className="space-y-2">
            <label className="text-xs font-semibold text-neutral-500 uppercase">Цена Sima (₽)</label>
            <div className="flex items-center gap-2">
              <input 
                type="number" 
                placeholder="От" 
                value={minPrice}
                onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                className={`w-full p-2 bg-neutral-50 border border-neutral-200 rounded-lg outline-none focus:ring-2 ${themeFocusRing}`}
              />
              <input 
                type="number" 
                placeholder="До" 
                value={maxPrice}
                onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                className={`w-full p-2 bg-neutral-50 border border-neutral-200 rounded-lg outline-none focus:ring-2 ${themeFocusRing}`}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-neutral-500 uppercase">Остаток Sima (шт)</label>
            <div className="flex items-center gap-2">
              <input 
                type="number" 
                placeholder="От" 
                value={minStock}
                onChange={(e) => { setMinStock(e.target.value); setPage(1); }}
                className={`w-full p-2 bg-neutral-50 border border-neutral-200 rounded-lg outline-none focus:ring-2 ${themeFocusRing}`}
              />
              <input 
                type="number" 
                placeholder="До" 
                value={maxStock}
                onChange={(e) => { setMaxStock(e.target.value); setPage(1); }}
                className={`w-full p-2 bg-neutral-50 border border-neutral-200 rounded-lg outline-none focus:ring-2 ${themeFocusRing}`}
              />
            </div>
          </div>

          <div className="flex items-end">
            <button 
              onClick={() => {
                setFilterActive('all');
                setMinPrice('');
                setMaxPrice('');
                setMinStock('');
                setMaxStock('');
                setSearch('');
              }}
              className="w-full py-2 text-sm font-medium text-neutral-500 hover:text-neutral-700 transition-colors"
            >
              Сбросить фильтры
            </button>
          </div>
        </div>
      )}

      {syncMessage && (
        <div className={`p-4 rounded-lg border flex items-center gap-3 animate-in fade-in slide-in-from-top-2 ${
          syncMessage.startsWith('Ошибка') ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'
        }`}>
          {syncMessage.startsWith('Ошибка') ? <AlertCircle size={20} /> : <RefreshCw size={20} className="animate-spin" />}
          {syncMessage}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${themeBorder}`}></div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-neutral-500">
            <Package size={48} className="mb-4 text-neutral-300" />
            <p>{debouncedSearch || showFilters ? 'Ничего не найдено' : 'Список товаров пуст'}</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200">
                    <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Товар</th>
                    <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">{platform === 'ozon' ? 'Offer ID' : 'Баркод'}</th>
                    <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Sima Цена/Остаток</th>
                    <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">МП Остаток</th>
                    <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Статус</th>
                    <th className="px-6 py-4 text-xs font-semibold text-neutral-500 uppercase tracking-wider">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {items.map((item, index) => (
                    <tr key={`${item.art}-${item.barcode || item.offer_id}-${index}`} className={`hover:bg-neutral-50 transition-colors ${item.is_active === 0 ? 'opacity-60' : ''}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-500">
                            <Package size={20} />
                          </div>
                          <div>
                            <div className="font-medium text-neutral-900">{item.art}</div>
                            <a 
                              href={`https://www.sima-land.ru/search/?q=${item.art}`}
                              target="_blank"
                              rel="noreferrer"
                              className={`text-[10px] ${themeText} hover:underline flex items-center gap-0.5`}
                            >
                              Сима-Ленд <ExternalLink size={10} />
                            </a>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-neutral-600">
                        {platform === 'ozon' ? item.offer_id : item.barcode}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-neutral-900">
                          {item.sima_price && item.sima_price > 0 ? `${item.sima_price} ₽` : '—'}
                        </div>
                        <div className="text-xs text-neutral-500">
                          {item.sima_stock && item.sima_stock > 0 ? `${item.sima_stock} шт` : '0 шт'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.last_stock > 0 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                            : 'bg-rose-50 text-rose-700 border border-rose-100'
                        }`}>
                          {item.last_stock || 0} шт
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {item.is_active === 1 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                            Синхронизируется
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400">
                            <div className="w-1.5 h-1.5 rounded-full bg-neutral-300"></div>
                            Отключен
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => toggleItem(item.art)}
                            title={item.is_active === 1 ? "Отключить синхронизацию" : "Включить синхронизацию"}
                            className={`p-2 rounded-lg transition-colors ${
                              item.is_active === 1 
                                ? 'text-neutral-400 hover:bg-neutral-100 hover:text-rose-600' 
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {item.is_active === 1 ? <PowerOff size={18} /> : <Power size={18} />}
                          </button>
                          <button 
                            onClick={() => deleteItem(item.art)}
                            title={deletingArt === item.art ? "Нажмите еще раз для удаления" : "Удалить товар"}
                            className={`p-2 rounded-lg transition-all ${
                              deletingArt === item.art 
                                ? 'bg-rose-600 text-white shadow-sm scale-110' 
                                : 'text-neutral-400 hover:bg-rose-50 hover:text-rose-600'
                            }`}
                          >
                            {deletingArt === item.art ? <Trash2 size={18} className="animate-pulse" /> : <Trash2 size={18} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="px-6 py-4 border-t border-neutral-200 bg-neutral-50 flex items-center justify-between">
              <div className="text-sm text-neutral-500">
                Показано <span className="font-medium text-neutral-900">{items.length}</span> из <span className="font-medium text-neutral-900">{totalItems}</span> товаров
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1 rounded border bg-white text-sm font-medium text-neutral-600 hover:bg-neutral-50 disabled:opacity-50 transition-colors"
                >
                  Назад
                </button>
                <div className="text-sm text-neutral-500">
                  Страница <span className="font-medium text-neutral-900">{page}</span> из <span className="font-medium text-neutral-900">{totalPages}</span>
                </div>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1 rounded border bg-white text-sm font-medium text-neutral-600 hover:bg-neutral-50 disabled:opacity-50 transition-colors"
                >
                  Вперед
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
