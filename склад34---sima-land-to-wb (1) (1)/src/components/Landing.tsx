import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowRight, 
  RefreshCw, 
  TrendingUp, 
  Package, 
  ShieldCheck, 
  Zap, 
  CheckCircle2, 
  BarChart3, 
  Play,
  Layers,
  Cpu,
  Lock,
  Star,
  MousePointer2,
  Clock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Auth from './Auth';

const FeatureCard = ({ icon: Icon, title, description, delay = 0 }: any) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay }}
    className="group p-8 rounded-3xl bg-white border border-neutral-200/60 hover:border-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300"
  >
    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
      <Icon size={24} />
    </div>
    <h3 className="text-xl font-bold text-neutral-900 mb-3 font-display">{title}</h3>
    <p className="text-neutral-500 leading-relaxed font-sans">
      {description}
    </p>
  </motion.div>
);

const StatItem = ({ label, value }: any) => (
  <div className="text-center">
    <div className="text-3xl font-bold text-neutral-900 font-display mb-1">{value}</div>
    <div className="text-sm text-neutral-500 font-sans uppercase tracking-wider">{label}</div>
  </div>
);

export default function Landing() {
  const [showAuth, setShowAuth] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleAuthSuccess = () => {
    setShowAuth(false);
    navigate('/app/wb');
  };

  return (
    <div className="min-h-screen bg-white font-sans text-neutral-900 selection:bg-indigo-100 selection:text-indigo-900 overflow-x-hidden">
      {/* Navigation */}
      <nav className={`fixed w-full top-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white/80 backdrop-blur-md border-b border-neutral-200/50 py-3' : 'bg-transparent py-6'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2 group cursor-pointer">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200 group-hover:rotate-12 transition-transform duration-300">
                <RefreshCw className="text-white" size={20} />
              </div>
              <span className="text-2xl font-bold tracking-tight text-neutral-900 font-display">СКЛАД34</span>
            </div>
            
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm font-medium text-neutral-600 hover:text-indigo-600 transition-colors">Возможности</a>
              <a href="#how-it-works" className="text-sm font-medium text-neutral-600 hover:text-indigo-600 transition-colors">Как это работает</a>
              <a href="#pricing" className="text-sm font-medium text-neutral-600 hover:text-indigo-600 transition-colors">Тарифы</a>
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowAuth(true)}
                className="hidden sm:block text-sm font-semibold text-neutral-900 hover:text-indigo-600 transition-colors"
              >
                Войти
              </button>
              <button 
                onClick={() => setShowAuth(true)}
                className="inline-flex items-center justify-center px-6 py-3 rounded-full text-sm font-bold text-white bg-neutral-900 hover:bg-neutral-800 transition-all hover:shadow-lg active:scale-95"
              >
                Начать работу
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-indigo-50/50 rounded-full blur-[120px] -z-10"></div>
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-purple-50/50 rounded-full blur-[100px] -z-10"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold uppercase tracking-widest mb-8">
                <span className="flex h-2 w-2 rounded-full bg-indigo-600 animate-pulse"></span>
                Синхронизация нового поколения
              </div>
              
              <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight text-neutral-900 mb-8 leading-[1.05] font-display">
                Ваш склад на <span className="text-indigo-600">автопилоте</span>
              </h1>
              
              <p className="text-xl text-neutral-500 mb-10 leading-relaxed max-w-xl font-sans">
                Автоматическая синхронизация остатков и цен между Сима-Ленд и вашими магазинами на Wildberries и Ozon. 
                <span className="text-neutral-900 font-medium"> Забудьте о ручном обновлении и штрафах за отсутствие товара.</span>
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-12">
                <button 
                  onClick={() => setShowAuth(true)}
                  className="group relative inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-lg font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 hover:shadow-2xl hover:-translate-y-1"
                >
                  Начать работу
                  <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </div>

              <div className="flex items-center gap-8 pt-4 border-t border-neutral-100">
                <StatItem label="Пользователей" value="2,400+" />
                <div className="w-px h-10 bg-neutral-100"></div>
                <StatItem label="Товаров" value="1.2M+" />
                <div className="w-px h-10 bg-neutral-100"></div>
                <StatItem label="Обновлений/день" value="450K+" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
              className="relative lg:ml-8"
            >
              {/* Dashboard Mockup */}
              <div className="relative z-10 rounded-3xl border border-neutral-200 bg-white shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] overflow-hidden">
                <div className="bg-neutral-50 border-b border-neutral-200 px-6 py-4 flex items-center justify-between">
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-neutral-300"></div>
                    <div className="w-3 h-3 rounded-full bg-neutral-300"></div>
                    <div className="w-3 h-3 rounded-full bg-neutral-300"></div>
                  </div>
                  <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">sklad34.ru/dashboard</div>
                  <div className="w-10"></div>
                </div>
                
                <div className="p-8">
                  <div className="flex items-center justify-between mb-8">
                    <div className="h-6 bg-neutral-100 rounded-full w-32"></div>
                    <div className="flex gap-2">
                      <div className="h-8 w-20 bg-indigo-50 rounded-lg"></div>
                      <div className="h-8 w-8 bg-neutral-50 rounded-lg"></div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-6 mb-8">
                    <div className="p-6 rounded-2xl bg-neutral-50 border border-neutral-100">
                      <div className="h-3 bg-neutral-200 rounded-full w-16 mb-4"></div>
                      <div className="h-8 bg-indigo-200 rounded-lg w-24"></div>
                    </div>
                    <div className="p-6 rounded-2xl bg-neutral-50 border border-neutral-100">
                      <div className="h-3 bg-neutral-200 rounded-full w-16 mb-4"></div>
                      <div className="h-8 bg-emerald-200 rounded-lg w-20"></div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-xl border border-neutral-100">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-neutral-100"></div>
                          <div className="space-y-2">
                            <div className="h-3 bg-neutral-200 rounded-full w-32"></div>
                            <div className="h-2 bg-neutral-100 rounded-full w-20"></div>
                          </div>
                        </div>
                        <div className="h-6 w-16 bg-emerald-50 rounded-full"></div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Floating elements */}
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-6 -right-6 z-20 p-4 rounded-2xl bg-white shadow-xl border border-neutral-100 flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <div className="text-[10px] text-neutral-400 font-bold uppercase">Продажи</div>
                  <div className="text-lg font-bold text-neutral-900">+24%</div>
                </div>
              </motion.div>

              <motion.div 
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute -bottom-10 -left-10 z-20 p-5 rounded-2xl bg-white shadow-xl border border-neutral-100"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                    <Zap size={16} />
                  </div>
                  <div className="text-sm font-bold">Синхронизация</div>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className={`h-8 w-2 rounded-full ${i < 5 ? 'bg-indigo-500' : 'bg-neutral-100'}`}></div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Trusted By */}
      <section className="py-20 border-y border-neutral-100 bg-neutral-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm font-bold text-neutral-400 uppercase tracking-[0.2em] mb-12">Интеграция с крупнейшими площадками</p>
          <div className="flex flex-wrap justify-center items-center gap-12 md:gap-24 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#cb11ab] to-[#8a0b74] flex items-center justify-center font-bold text-white text-xs">WB</div>
              <span className="text-xl font-bold text-neutral-900 font-display">Wildberries</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#005bff] to-[#003b99] flex items-center justify-center font-bold text-white text-xs">OZ</div>
              <span className="text-xl font-bold text-neutral-900 font-display">Ozon</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-neutral-900 flex items-center justify-center font-bold text-white text-xs">SL</div>
              <span className="text-xl font-bold text-neutral-900 font-display">Сима-Ленд</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-4xl lg:text-5xl font-bold text-neutral-900 mb-6 font-display">Всё, что нужно для масштабирования</h2>
            <p className="text-lg text-neutral-500 font-sans leading-relaxed">
              Мы автоматизировали самые сложные процессы, чтобы вы могли сосредоточиться на поиске новых товаров и росте прибыли.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={Zap}
              title="Автоматическая синхронизация"
              description="Обновление остатков от каждых 10 минут до 6 часов в зависимости от тарифа. Система работает 24/7 без вашего участия."
              delay={0.1}
            />
            <FeatureCard 
              icon={BarChart3}
              title="Гибкое ценообразование"
              description="Настройка наценки (фикс + %) отдельно для каждого маркетплейса. Система автоматически пересчитывает цены при изменении у поставщика."
              delay={0.2}
            />
            <FeatureCard 
              icon={ShieldCheck}
              title="Контроль остатков"
              description="Установка неснижаемого остатка. Если товара на Сима-Ленд меньше заданного порога, система автоматически обнулит его на маркетплейсе."
              delay={0.3}
            />
            <FeatureCard 
              icon={Layers}
              title="Массовая привязка"
              description="Удобная загрузка связок артикулов через Excel. Привязывайте тысячи товаров за один раз и управляйте ими в едином окне."
              delay={0.4}
            />
            <FeatureCard 
              icon={Cpu}
              title="Поддержка маркетплейсов"
              description="Полноценная работа с API Wildberries или Ozon. Выбирайте нужную площадку и синхронизируйте остатки и цены в автоматическом режиме."
              delay={0.5}
            />
            <FeatureCard 
              icon={Lock}
              title="Безопасность"
              description="Ваши API-ключи хранятся в зашифрованном виде. Мы используем только официальные методы интеграции маркетплейсов."
              delay={0.6}
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-32 bg-neutral-900 text-white overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_20%,rgba(79,70,229,0.15),transparent_50%)]"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-20 items-center">
            <div>
              <h2 className="text-4xl lg:text-5xl font-bold mb-8 font-display leading-tight">Запуск за 15 минут</h2>
              <p className="text-xl text-neutral-400 mb-12 font-sans leading-relaxed">
                Процесс настройки максимально упрощен. Вам не нужно быть программистом, чтобы начать автоматизацию.
              </p>
              
              <div className="space-y-10">
                {[
                  { step: '01', title: 'Подключите API ключи', desc: 'Добавьте ключи от Wildberries или Ozon в личном кабинете.' },
                  { step: '02', title: 'Загрузите связки', desc: 'Загрузите Excel-файл, где указаны артикулы Сима-Ленд и ваши артикулы.' },
                  { step: '03', title: 'Настройте правила', desc: 'Укажите наценку и неснижаемый остаток для ваших товаров.' },
                  { step: '04', title: 'Включите автопилот', desc: 'Система начнет синхронизацию и будет работать 24/7.' },
                ].map((item, idx) => (
                  <div key={idx} className="flex gap-6 group">
                    <div className="text-4xl font-black text-neutral-800 group-hover:text-indigo-500 transition-colors duration-300 font-display">{item.step}</div>
                    <div>
                      <h3 className="text-xl font-bold mb-2 font-display">{item.title}</h3>
                      <p className="text-neutral-400 font-sans">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-indigo-600/20 blur-[100px] rounded-full"></div>
              <div className="relative p-8 rounded-[2.5rem] bg-neutral-800 border border-neutral-700 shadow-2xl">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                    <RefreshCw size={24} />
                  </div>
                  <div>
                    <div className="font-bold text-lg font-display">Статус системы</div>
                    <div className="text-emerald-400 text-xs font-bold uppercase tracking-widest">Все системы работают в штатном режиме</div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-700/50">
                    <div className="flex justify-between mb-4">
                      <span className="text-sm font-bold text-neutral-400 uppercase tracking-wider">Последняя синхронизация</span>
                      <span className="text-sm text-indigo-400 font-mono">2 мин назад</span>
                    </div>
                    <div className="h-2 bg-neutral-800 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        whileInView={{ width: '100%' }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="h-full bg-indigo-500"
                      ></motion.div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-700/50 text-center">
                      <div className="text-2xl font-bold mb-1 font-display text-emerald-400">15,402</div>
                      <div className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Обновлено цен</div>
                    </div>
                    <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-700/50 text-center">
                      <div className="text-2xl font-bold mb-1 font-display text-indigo-400">8,921</div>
                      <div className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Обновлено остатков</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-4xl lg:text-5xl font-bold text-neutral-900 mb-6 font-display">Прозрачные тарифы</h2>
            <p className="text-lg text-neutral-500 font-sans leading-relaxed">
              Выберите подходящий план для вашего бизнеса. Никаких скрытых платежей.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              { name: 'Начальный', price: '2,000', desc: 'Для одной площадки (WB или Ozon)', features: ['До 900 товаров', 'Синхронизация раз в 6ч', 'Поддержка WB или Ozon', 'Настройка наценки'] },
              { name: 'СТАНДАРТ', price: '6,000', desc: 'Для одной площадки (WB или Ozon)', features: ['До 8,000 товаров', 'Синхронизация раз в 40 мин', 'Приоритетная поддержка', 'Авто-обновление цен'], popular: true },
              { name: 'ПРО', price: '13,000', desc: 'Для одной площадки (WB или Ozon)', features: ['До 40,000 товаров', 'Синхронизация раз в 20 мин', 'Максимальные лимиты', 'Все функции включены'] },
            ].map((plan, idx) => (
              <div key={idx} className={`relative p-8 rounded-[2.5rem] border ${
                plan.popular ? 'border-indigo-600 shadow-2xl shadow-indigo-500/10' : 'border-neutral-200'
              } flex flex-col`}>
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-indigo-600 text-white text-xs font-bold rounded-full uppercase tracking-widest">
                    Популярный
                  </div>
                )}
                <div className="mb-8">
                  <h3 className="text-xl font-bold text-neutral-900 mb-2 font-display">{plan.name}</h3>
                  <p className="text-sm text-neutral-500 font-sans">{plan.desc}</p>
                </div>
                <div className="mb-8">
                  <span className="text-5xl font-bold text-neutral-900 font-display">{plan.price}</span>
                  <span className="text-neutral-500 font-sans ml-2">₽/мес</span>
                </div>
                <ul className="space-y-4 mb-10 flex-1">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm text-neutral-600">
                      <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button 
                  onClick={() => setShowAuth(true)}
                  className={`w-full py-4 rounded-2xl text-sm font-bold transition-all ${
                    plan.popular ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200' : 'bg-neutral-900 text-white hover:bg-neutral-800'
                  }`}
                >
                  Выбрать тариф
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="relative rounded-[3rem] bg-neutral-900 overflow-hidden p-12 lg:p-24 text-center">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(79,70,229,0.2),transparent_70%)]"></div>
            <div className="relative z-10 max-w-3xl mx-auto">
              <h2 className="text-4xl lg:text-6xl font-bold text-white mb-8 font-display leading-tight">
                Начните продавать больше уже сегодня
              </h2>
              <p className="text-xl text-neutral-400 mb-12 font-sans leading-relaxed">
                Присоединяйтесь к 2,400+ селлерам, которые уже автоматизировали свой склад. 
                Начните масштабировать свой бизнес прямо сейчас.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button 
                  onClick={() => setShowAuth(true)}
                  className="px-10 py-5 rounded-full text-lg font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20 hover:shadow-2xl active:scale-95"
                >
                  Создать аккаунт
                </button>
                <button 
                  onClick={() => setShowAuth(true)}
                  className="px-10 py-5 rounded-full text-lg font-bold text-white bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-all border border-white/10"
                >
                  Связаться с нами
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white py-20 border-t border-neutral-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                  <RefreshCw size={20} />
                </div>
                <span className="text-2xl font-bold text-neutral-900 font-display">СКЛАД34</span>
              </div>
              <p className="text-neutral-500 max-w-sm mb-8 font-sans leading-relaxed">
                Профессиональный сервис автоматизации для селлеров на маркетплейсах. 
                Мы помогаем расти быстрее, избавляя от рутины.
              </p>
              <div className="flex gap-4">
                {/* Social icons could go here */}
              </div>
            </div>
            
            <div>
              <h4 className="font-bold text-neutral-900 mb-6 font-display uppercase tracking-widest text-xs">Продукт</h4>
              <ul className="space-y-4 text-sm text-neutral-500 font-sans">
                <li><a href="#" className="hover:text-indigo-600 transition-colors">Возможности</a></li>
                <li><a href="#" className="hover:text-indigo-600 transition-colors">Интеграции</a></li>
                <li><a href="#" className="hover:text-indigo-600 transition-colors">Тарифы</a></li>
                <li><a href="#" className="hover:text-indigo-600 transition-colors">Обновления</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-neutral-900 mb-6 font-display uppercase tracking-widest text-xs">Компания</h4>
              <ul className="space-y-4 text-sm text-neutral-500 font-sans">
                <li><a href="#" className="hover:text-indigo-600 transition-colors">О нас</a></li>
                <li><a href="#" className="hover:text-indigo-600 transition-colors">Блог</a></li>
                <li><a href="#" className="hover:text-indigo-600 transition-colors">Контакты</a></li>
                <li><a href="#" className="hover:text-indigo-600 transition-colors">Политика конфиденциальности</a></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-neutral-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-neutral-400 text-sm font-sans">
              © {new Date().getFullYear()} СКЛАД34. Все права защищены.
            </p>
            <div className="flex gap-8 text-xs font-bold text-neutral-400 uppercase tracking-widest">
              <a href="#" className="hover:text-neutral-900 transition-colors">Публичная оферта</a>
              <a href="#" className="hover:text-neutral-900 transition-colors">Cookies</a>
            </div>
          </div>
        </div>
      </footer>

      {showAuth && (
        <Auth 
          onClose={() => setShowAuth(false)} 
          onSuccess={handleAuthSuccess} 
        />
      )}
    </div>
  );
}
