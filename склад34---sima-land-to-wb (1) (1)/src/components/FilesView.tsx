import React, { useState } from 'react';
import { Upload, Download, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { auth } from '../firebase';

export default function FilesView({ refreshData, platform }: { refreshData: () => void, platform: 'wb' | 'ozon' }) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setMessage('');
      setError('');
    }
  };

  const handleUpload = async () => {
    const user = auth.currentUser;
    if (!user) return;

    if (!file) {
      setError('Выберите файл для загрузки');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setMessage('');
    setError('');

    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/files/upload?platform=${platform}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData,
      });

      let data;
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(`Ошибка сервера (${res.status}): ${text.substring(0, 100)}...`);
      }

      if (res.ok) {
        setMessage(`Успешно загружено ${data.count} товаров`);
        setFile(null);
        refreshData();
      } else {
        setError(data.error || 'Ошибка загрузки файла');
      }
    } catch (err: any) {
      console.error('Upload fetch error:', err);
      setError(err.message || 'Сетевая ошибка при загрузке файла');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async () => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/files/download?platform=${platform}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) throw new Error('Download failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `items_${platform}_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError('Ошибка при скачивании файла');
    }
  };

  const themeBg = platform === 'wb' ? 'bg-purple-600' : 'bg-blue-600';
  const themeHoverBg = platform === 'wb' ? 'hover:bg-purple-700' : 'hover:bg-blue-700';
  const themeLightBg = platform === 'wb' ? 'bg-purple-50' : 'bg-blue-50';
  const themeLightText = platform === 'wb' ? 'text-purple-600' : 'text-blue-600';
  const themeBorder = platform === 'wb' ? 'border-purple-500' : 'border-blue-500';
  const themeLightBorder = platform === 'wb' ? 'border-purple-300' : 'border-blue-300';
  const themeText = platform === 'wb' ? 'text-purple-700' : 'text-blue-700';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-neutral-900">Файлы {platform === 'ozon' ? 'Ozon' : 'Wildberries'}</h2>
        <p className="text-neutral-500">Управление списком товаров через Excel</p>
      </div>

      {message && (
        <div className="p-4 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-100 flex items-center gap-3">
          <FileSpreadsheet size={20} />
          {message}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 rounded-lg border border-rose-100 flex items-center gap-3">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-3 ${themeLightBg} ${themeLightText} rounded-xl`}>
              <Upload size={24} />
            </div>
            <h3 className="text-lg font-bold text-neutral-900">Загрузить товары</h3>
          </div>
          
          <p className="text-sm text-neutral-500 mb-6 flex-1">
            Загрузите Excel-файл (.xlsx) с колонками: <strong>art</strong>, <strong>barcode</strong>, <strong>art_wb</strong> и <strong>offer_id</strong>.
            <br /><br />
            {platform === 'ozon' ? (
              <>Для <strong>Ozon</strong> обязательны колонки <strong>art</strong> и <strong>offer_id</strong>.</>
            ) : (
              <>Для <strong>Wildberries</strong> обязательны колонки <strong>art</strong> и <strong>barcode</strong>.</>
            )}
            <br /><br />
            <span className="text-rose-500 font-medium">Внимание:</span> Текущий список товаров будет полностью заменен новым.
          </p>

          <div className="space-y-4">
            <div className="relative">
              <input
                type="file"
                accept=".xlsx, .xls"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className={`
                w-full px-4 py-3 border-2 border-dashed rounded-xl text-center transition-colors
                ${file ? `${themeBorder} ${themeLightBg}` : `border-neutral-300 hover:${themeLightBorder} bg-neutral-50`}
              `}>
                <span className={`text-sm font-medium ${file ? themeText : 'text-neutral-500'}`}>
                  {file ? file.name : 'Нажмите или перетащите файл сюда'}
                </span>
              </div>
            </div>

            <button
              onClick={handleUpload}
              disabled={!file || uploading}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 ${themeBg} text-white font-medium rounded-xl ${themeHoverBg} transition-colors disabled:opacity-50`}
            >
              {uploading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Загрузка...
                </>
              ) : (
                <>
                  <Upload size={20} />
                  Загрузить файл
                </>
              )}
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Download size={24} />
            </div>
            <h3 className="text-lg font-bold text-neutral-900">Скачать товары</h3>
          </div>
          
          <p className="text-sm text-neutral-500 mb-6 flex-1">
            Скачайте текущий список товаров с актуальными остатками в формате Excel.
            <br /><br />
            Файл будет содержать колонки: art, barcode, art_wb, offer_id, last_stock.
          </p>

          <button
            onClick={handleDownload}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 bg-white border border-neutral-200 ${themeText} font-medium rounded-xl hover:bg-neutral-50 transition-colors`}
          >
            <Download size={20} />
            Скачать Excel
          </button>
        </div>
      </div>
    </div>
  );
}
