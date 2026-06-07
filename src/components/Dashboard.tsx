import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import {
  TrendingUp,
  Phone,
  Map,
  MousePointerClick,
  Star,
  Building,
  CheckCircle,
  AlertTriangle,
  Clock,
  CalendarClock
} from 'lucide-react';
import { Location, Post } from '../utils/storage';
import EmptyState from './EmptyState';

interface DashboardProps {
  locations: Location[];
  activeLocation: Location | null;
  setActiveLocation: (loc: Location) => void;
  onNavigateToTab: (tab: string) => void;
  posts?: Post[];
}

function useCountdown(targetIso: string | null | undefined): string {
  const { t } = useTranslation();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!targetIso) return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [targetIso]);
  if (!targetIso) return '—';
  const target = new Date(targetIso).getTime();
  const diff = target - now;
  if (diff <= 0) return t('dashboard.countdown.publishNow');
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return t('dashboard.countdown.minutes', { count: Math.max(1, mins) });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t('dashboard.countdown.hours', { hours, minutes: mins % 60 });
  const days = Math.floor(hours / 24);
  return t('dashboard.countdown.days', { days, hours: hours % 24 });
}

export default function Dashboard({ locations, activeLocation, setActiveLocation, onNavigateToTab, posts = [] }: DashboardProps) {
  const { t } = useTranslation();
  const [metricView, setMetricView] = useState<'all' | 'clicks' | 'calls' | 'routes'>('all');

  const performanceData = [
    { name: t('dashboard.chart.months.jan'), clicks: 430, calls: 65, routes: 180 },
    { name: t('dashboard.chart.months.feb'), clicks: 590, calls: 88, routes: 240 },
    { name: t('dashboard.chart.months.mar'), clicks: 880, calls: 120, routes: 390 },
    { name: t('dashboard.chart.months.apr'), clicks: 810, calls: 110, routes: 340 },
    { name: t('dashboard.chart.months.may'), clicks: 1250, calls: 145, routes: 510 },
    { name: t('dashboard.chart.months.jun'), clicks: 1480, calls: 162, routes: 620 },
  ];

  const upcomingPosts = posts
    .filter((p) => p.status === 'scheduled' && p.scheduledAt)
    .sort((a, b) => (a.scheduledAt || '').localeCompare(b.scheduledAt || ''))
    .slice(0, 3);
  const nextPost = upcomingPosts[0] || null;
  const nextCountdown = useCountdown(nextPost?.scheduledAt);

  if (!activeLocation) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title={t('dashboard.noLocationTitle')}
        description={t('dashboard.noLocationDesc')}
        actionLabel={t('dashboard.noLocationAction')}
        onAction={() => onNavigateToTab('settings')}
      />
    );
  }

  // Estatísticas simuladas
  const stats = [
    { 
      label: t('dashboard.stats.clicks.label'),
      value: '1.480', 
      change: '+18.4%', 
      positive: true, 
      icon: MousePointerClick, 
      color: 'from-violet-500 to-indigo-500',
      description: t('dashboard.stats.clicks.description')
    },
    { 
      label: t('dashboard.stats.calls.label'),
      value: '162', 
      change: '+14.9%', 
      positive: true, 
      icon: Phone, 
      color: 'from-cyan-500 to-blue-500',
      description: t('dashboard.stats.calls.description')
    },
    { 
      label: t('dashboard.stats.routes.label'),
      value: '620', 
      change: '+26.5%', 
      positive: true, 
      icon: Map, 
      color: 'from-emerald-500 to-teal-500',
      description: t('dashboard.stats.routes.description')
    },
    { 
      label: t('dashboard.stats.rating.label'),
      value: '4.8', 
      change: t('dashboard.stats.excellence'), 
      positive: true, 
      icon: Star, 
      color: 'from-amber-500 to-yellow-500',
      description: t('dashboard.stats.rating.description')
    },
  ];

  return (
    <div className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-8 max-w-7xl mx-auto w-full">
      {/* Header com Seletor de Locais */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight font-sans">{t('dashboard.title')}</h2>
          <p className="text-slate-400 text-sm mt-1">{t('dashboard.subtitle')}</p>
        </div>
        
        {/* Selector Dropdown */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('dashboard.viewing')}</span>
          <div className="relative">
            <select
              value={activeLocation.id}
              onChange={(e) => {
                const found = locations.find(loc => loc.id === e.target.value);
                if (found) setActiveLocation(found);
              }}
              className="bg-slate-900 border border-slate-700 text-slate-200 text-sm rounded-xl px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all cursor-pointer font-semibold shadow-md"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  🏢 {loc.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid de Estatísticas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div 
              key={i} 
              className="glass-panel glass-panel-hover p-6 rounded-2xl relative glow-card"
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{stat.label}</p>
                  <p className="text-3xl font-extrabold text-white tracking-tight leading-none pt-1">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-xl bg-gradient-to-tr ${stat.color} shadow-lg shadow-black/10`}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
              </div>
              
              <div className="flex items-center gap-1.5 mt-4 text-xs font-medium">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-bold">{stat.change}</span>
                <span className="text-slate-500">{t('dashboard.thisMonth')}</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 truncate">{stat.description}</p>
            </div>
          );
        })}
      </div>

      {/* Seção de Gráficos e Otimização */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Gráfico Recharts */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-800/60 pb-4">
            <div>
              <h3 className="text-base font-bold text-white">{t('dashboard.chart.title')}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{t('dashboard.chart.subtitle')}</p>
            </div>
            
            {/* Abas de visualização rápida */}
            <div className="flex bg-slate-900 border border-slate-800 p-0.5 rounded-lg text-xs font-bold shadow-inner">
              <button 
                onClick={() => setMetricView('all')}
                className={`px-3 py-1.5 rounded-md transition-all ${metricView === 'all' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                {t('dashboard.chart.tabs.all')}
              </button>
              <button 
                onClick={() => setMetricView('clicks')}
                className={`px-3 py-1.5 rounded-md transition-all ${metricView === 'clicks' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                {t('dashboard.chart.tabs.clicks')}
              </button>
              <button 
                onClick={() => setMetricView('calls')}
                className={`px-3 py-1.5 rounded-md transition-all ${metricView === 'calls' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                {t('dashboard.chart.tabs.calls')}
              </button>
            </div>
          </div>

          <div className="h-80 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              {metricView === 'all' ? (
                <AreaChart data={performanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCliques" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorRotas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.5} />
                  <XAxis dataKey="name" stroke="#64748b" tickLine={false} />
                  <YAxis stroke="#64748b" tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                    labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Area type="monotone" dataKey="clicks" name={t('dashboard.chart.legend.clicks')} stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorCliques)" />
                  <Area type="monotone" dataKey="routes" name={t('dashboard.chart.legend.routes')} stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRotas)" />
                </AreaChart>
              ) : metricView === 'clicks' ? (
                <AreaChart data={performanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCliquesOnly" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#a78bfa" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.5} />
                  <XAxis dataKey="name" stroke="#64748b" tickLine={false} />
                  <YAxis stroke="#64748b" tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                  <Area type="monotone" dataKey="clicks" name={t('dashboard.chart.legend.clicks')} stroke="#a78bfa" strokeWidth={3} fillOpacity={1} fill="url(#colorCliquesOnly)" />
                </AreaChart>
              ) : (
                <BarChart data={performanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.5} />
                  <XAxis dataKey="name" stroke="#64748b" tickLine={false} />
                  <YAxis stroke="#64748b" tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                  <Legend verticalAlign="top" height={36} />
                  <Bar dataKey="calls" name={t('dashboard.chart.legend.calls')} fill="#22d3ee" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Diagnóstico de Otimização Geo-SEO */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3">{t('dashboard.diagnosis.title')}</h3>
            
            <div className="space-y-3.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">{t('dashboard.diagnosis.photos')}</span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" /> {t('dashboard.diagnosis.photosStatus')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">{t('dashboard.diagnosis.gps')}</span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" /> {t('dashboard.diagnosis.gpsStatus')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">{t('dashboard.diagnosis.iptc')}</span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" /> {t('dashboard.diagnosis.iptcStatus')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">{t('dashboard.diagnosis.directories')}</span>
                <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" /> {t('dashboard.diagnosis.directoriesStatus', { count: 1 })}
                </span>
              </div>
            </div>
            
            {/* Gráfico circular de saúde SEO simulado */}
            <div className="pt-4 flex items-center justify-center">
              <div className="relative h-28 w-28 flex items-center justify-center bg-slate-950 rounded-full border border-slate-800 shadow-inner">
                <div className="absolute inset-0 rounded-full border-4 border-dashed border-violet-500/30 animate-spin" style={{ animationDuration: '20s' }} />
                <div className="text-center z-10">
                  <p className="text-3xl font-extrabold text-gradient-purple-cyan leading-none">92%</p>
                  <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-1">{t('dashboard.diagnosis.score')}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="pt-6 border-t border-slate-800/60 mt-4 space-y-2">
            <p className="text-xs text-slate-400 text-center">{t('dashboard.cta.body')}</p>
            <button
              onClick={() => onNavigateToTab('geoseo')}
              className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all duration-300 hover:shadow-lg hover:shadow-violet-600/20 border border-violet-500/50 flex items-center justify-center gap-1.5"
            >
              <Building className="h-3.5 w-3.5" />
              {t('dashboard.cta.button')}
            </button>
          </div>
        </div>
      </div>

      {/* Widget: Próximas Publicações Agendadas (Sprint 4) */}
      {posts.length > 0 && (
        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/60 pb-4 mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-violet-400" />
              <h3 className="text-base font-bold text-white">{t('dashboard.upcoming.title')}</h3>
              {upcomingPosts.length > 0 && (
                <span className="text-[10px] font-extrabold uppercase text-violet-300 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-md">
                  {t('dashboard.upcoming.count', { count: upcomingPosts.length })}
                </span>
              )}
            </div>
            {nextPost && (
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                {t('dashboard.upcoming.nextLabel')} <span className="text-cyan-300 font-bold">{nextCountdown}</span>
              </div>
            )}
          </div>

          {upcomingPosts.length === 0 ? (
            <EmptyState
              icon={Clock}
              title={t('dashboard.upcoming.emptyTitle')}
              description={t('dashboard.upcoming.emptyDesc')}
              actionLabel={t('dashboard.upcoming.emptyAction')}
              onAction={() => onNavigateToTab('posts')}
              variant="inline"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {upcomingPosts.map((post) => (
                <UpcomingPostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function UpcomingPostCard({ post }: { post: Post }) {
  const { t, i18n } = useTranslation();
  const countdown = useCountdown(post.scheduledAt);
  const date = post.scheduledAt ? new Date(post.scheduledAt) : null;
  const locale = i18n.language;
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 space-y-2 hover:border-violet-500/30 transition-all">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[9px] font-extrabold uppercase text-violet-300 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 rounded">
          {t('dashboard.upcoming.scheduled')}
        </span>
        <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.5 rounded">
          {countdown}
        </span>
      </div>
      {post.imageUrl && (
        <img
          src={post.imageUrl}
          alt="Thumbnail"
          className="w-full h-20 object-cover rounded-lg border border-slate-800"
        />
      )}
      <p className="text-[11px] text-slate-300 leading-snug line-clamp-2 min-h-[2.2rem]">
        {post.content}
      </p>
      <div className="flex items-center gap-2 text-[10px] text-slate-500 font-medium pt-1 border-t border-slate-800/60">
        <span className="flex items-center gap-1">
          📅 {date ? date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' }) : '—'}
        </span>
        <span className="flex items-center gap-1">
          ⏰ {date ? date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) : '—'}
        </span>
      </div>
    </div>
  );
}
