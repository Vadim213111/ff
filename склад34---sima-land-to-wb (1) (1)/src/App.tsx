/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Settings, 
  FileSpreadsheet, 
  CreditCard, 
  RefreshCw, 
  DollarSign,
  Activity,
  Menu,
  X,
  Package,
  LogOut,
  HelpCircle,
  Users
} from 'lucide-react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './firebase';
import Dashboard from './components/Dashboard';
import SettingsView from './components/SettingsView';
import FilesView from './components/FilesView';
import TariffView from './components/TariffView';
import LogsView from './components/LogsView';
import Landing from './components/Landing';
import ItemsView from './components/ItemsView';
import HelpView from './components/HelpView';
import AdminView from './components/AdminView';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function DashboardApp({ platform }: { platform: 'wb' | 'ozon' }) {
  const [currentView, setCurrentView] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchDashboardData = async () => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/dashboard?platform=${platform}`, {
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
      setUserData(data.user || {});
      setStats(data.stats || {
        totalItems: 0,
        withStock: 0,
        outOfStock: 0,
        wbItems: 0,
        ozonItems: 0
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [currentView, platform]);

  const navItems = [
    { id: 'dashboard', label: 'Дашборд', icon: LayoutDashboard },
    { id: 'items', label: 'Товары', icon: Package },
    { id: 'settings', label: 'Настройки', icon: Settings },
    { id: 'files', label: 'Файлы', icon: FileSpreadsheet },
    { id: 'tariff', label: 'Тариф', icon: CreditCard },
    { id: 'logs', label: 'Логи', icon: Activity },
    { id: 'help', label: 'Помощь', icon: HelpCircle },
  ];

  if (auth.currentUser?.email === 'xxoxc1122@gmail.com') {
    navItems.push({ id: 'admin', label: 'Админ-панель', icon: Users });
  }

  const themeColor = platform === 'wb' ? 'purple' : 'blue';
  const themeBg = platform === 'wb' ? 'bg-purple-600' : 'bg-blue-600';
  const themeText = platform === 'wb' ? 'text-purple-600' : 'text-blue-600';
  const themeBorder = platform === 'wb' ? 'border-purple-600' : 'border-blue-600';
  const themeActiveBg = platform === 'wb' ? 'bg-purple-50' : 'bg-blue-50';
  const themeActiveText = platform === 'wb' ? 'text-purple-700' : 'text-blue-700';
  const themeIcon = platform === 'wb' ? 'text-purple-600' : 'text-blue-600';

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard user={userData} stats={stats} refreshData={fetchDashboardData} platform={platform} />;
      case 'items':
        return <ItemsView platform={platform} />;
      case 'settings':
        return <SettingsView user={userData} refreshData={fetchDashboardData} platform={platform} />;
      case 'files':
        return <FilesView refreshData={fetchDashboardData} platform={platform} />;
      case 'tariff':
        return <TariffView user={userData} refreshData={fetchDashboardData} platform={platform} />;
      case 'logs':
        return <LogsView platform={platform} />;
      case 'help':
        return <HelpView platform={platform} />;
      case 'admin':
        return <AdminView platform={platform} />;
      default:
        return <Dashboard user={userData} stats={stats} refreshData={fetchDashboardData} platform={platform} />;
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex">
      {/* Mobile menu button */}
      <button 
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-md shadow-sm"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-neutral-200 transform transition-transform duration-200 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-neutral-100">
            <Link to="/" className={`text-2xl font-bold ${themeText} flex items-center gap-2 hover:opacity-80 transition-opacity`}>
              <LayoutDashboard className={themeText} />
              СКЛАД34
            </Link>
            <div className="mt-4 flex bg-neutral-100 p-1 rounded-lg">
              <Link 
                to="/app/wb"
                className={`flex-1 text-center py-1.5 text-sm font-medium rounded-md transition-colors ${platform === 'wb' ? `bg-white ${themeText} shadow-sm` : 'text-neutral-500 hover:text-neutral-700'}`}
              >
                WB
              </Link>
              <Link 
                to="/app/ozon"
                className={`flex-1 text-center py-1.5 text-sm font-medium rounded-md transition-colors ${platform === 'ozon' ? `bg-white ${themeText} shadow-sm` : 'text-neutral-500 hover:text-neutral-700'}`}
              >
                Ozon
              </Link>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentView(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`
                    w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors
                    ${isActive 
                      ? `${themeActiveBg} ${themeActiveText}` 
                      : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'}
                  `}
                >
                  <Icon size={20} className={isActive ? themeIcon : 'text-neutral-400'} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-neutral-100 space-y-2">
            <div className="bg-neutral-50 rounded-xl p-4">
              <div className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">
                Тариф {platform === 'wb' ? 'WB' : 'Ozon'}
              </div>
              <div className={`font-semibold ${themeText}`}>
                {platform === 'wb' ? (userData?.tariff_wb || 'БЕСПЛАТНЫЙ') : (userData?.tariff_ozon || 'БЕСПЛАТНЫЙ')}
              </div>
              {(platform === 'wb' ? userData?.subscription_expires_wb : userData?.subscription_expires_ozon) && (
                <div className="text-xs text-neutral-500 mt-1">
                  До: {new Date(platform === 'wb' ? userData.subscription_expires_wb : userData.subscription_expires_ozon).toLocaleDateString()}
                </div>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <LogOut size={20} />
              Выйти
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 lg:p-8">
          <div className="max-w-5xl mx-auto">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            ) : (
              renderView()
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route 
          path="/app/wb" 
          element={
            <ProtectedRoute>
              <DashboardApp platform="wb" />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/app/ozon" 
          element={
            <ProtectedRoute>
              <DashboardApp platform="ozon" />
            </ProtectedRoute>
          } 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
