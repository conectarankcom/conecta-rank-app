import {
  LayoutDashboard,
  MapPin,
  FileText,
  MessageSquare,
  Radar,
  Settings,
  UserCheck,
  Zap,
  HelpCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Profile } from '../utils/storage';
import { NotificationPanel } from './NotificationPanel';
import LanguageSelector from './LanguageSelector';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  profile: Profile;
  onUpgrade: () => void;
  onLogout?: () => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, profile, onUpgrade, onLogout, isOpen, onClose }: SidebarProps) {
  const { t } = useTranslation();
  const allMenuItems = [
    { id: 'dashboard', name: t('sidebar.dashboard'), icon: LayoutDashboard, i18nKey: 'sidebar.dashboard' },
    { id: 'geoseo', name: t('sidebar.geoSeo'), icon: MapPin, i18nKey: 'sidebar.geoSeo' },
    { id: 'posts', name: t('sidebar.generator'), icon: FileText, i18nKey: 'sidebar.generator' },
    { id: 'reviews', name: t('sidebar.reviews'), icon: MessageSquare, i18nKey: 'sidebar.reviews' },
    { id: 'scanner', name: t('sidebar.scanner'), icon: Radar, i18nKey: 'sidebar.scanner' },
    { id: 'admin', name: t('sidebar.admin'), icon: UserCheck, adminOnly: true, i18nKey: 'sidebar.admin' },
    { id: 'settings', name: t('sidebar.settings'), icon: Settings, i18nKey: 'sidebar.settings' },
  ];

  const menuItems = allMenuItems.filter((item) => !item.adminOnly || profile.isAdmin);

  return (
    <aside className={`w-64 border-r border-slate-800 bg-slate-900/95 md:bg-slate-900/50 backdrop-blur-md flex flex-col min-h-screen text-slate-300 fixed md:relative inset-y-0 left-0 z-50 md:z-auto transition-transform duration-300 ease-in-out ${
      isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
    }`}>
      {/* Brand Header */}
      <div className="h-20 flex items-center justify-start px-6 border-b border-slate-800/80">
        <img 
          src="/media__1780306494358.png" 
          alt="Conecta Rank Logo" 
          className="h-10 object-contain max-w-[180px] select-none" 
          onError={(e) => {
            e.currentTarget.style.display = 'none';
            const fallback = document.getElementById('logo-fallback');
            if (fallback) fallback.classList.remove('hidden');
          }}
        />
        <div id="logo-fallback" className="hidden flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <Zap className="h-4.5 w-4.5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-base text-white leading-none font-sans">
              Conecta<span className="text-violet-400">Rank</span>
            </h1>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">GBP Geo-Engine</span>
          </div>
        </div>
      </div>

      {/* Language Selector */}
      <div className="px-4 pt-4">
        <LanguageSelector compact />
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                onClose?.();
              }}
              className={`w-full flex items-center px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 gap-3 ${
                isActive 
                  ? 'bg-violet-600/15 text-violet-400 border border-violet-500/20 shadow-md shadow-violet-500/5' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Icon className={`h-4.5 w-4.5 transition-transform duration-300 ${isActive ? 'scale-110 text-violet-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
              <span>{item.name}</span>
              {item.id === 'geoseo' && (
                <span className="ml-auto text-[10px] bg-cyan-500/10 text-cyan-400 font-semibold px-2 py-0.5 rounded-full border border-cyan-500/20">
                  {t('sidebar.coreBadge')}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User and Pricing Banner */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40">
        {/* PRO Badge / Upgrade Alert */}
        {!profile.isPro ? (
          <div className="mb-4 p-3.5 rounded-xl bg-gradient-to-br from-violet-950/50 to-slate-900 border border-violet-500/30 flex flex-col gap-2 shadow-inner">
            <div className="flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-violet-400" />
              <span className="text-xs font-bold text-slate-100">{t('sidebar.starterPlan')}</span>
            </div>
            <div className="flex justify-between items-center text-xs mt-1">
              <span className="text-slate-400">{t('sidebar.aiCreditsLabel')}</span>
              <span className="font-extrabold text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-md border border-violet-500/20">
                {t('sidebar.creditsRemaining', { count: profile.credits })}
              </span>
            </div>
            <button 
              onClick={() => {
                onUpgrade();
                onClose?.();
              }}
              className="w-full mt-1.5 py-2 px-3 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold transition-all duration-300 hover:shadow-lg hover:shadow-violet-600/20 border border-violet-500/50"
            >
              {t('sidebar.upgradeToPro')}
            </button>
          </div>
        ) : (
          <div className="mb-4 p-3 rounded-xl bg-gradient-to-br from-emerald-950/40 to-slate-900 border border-emerald-500/30 flex flex-col gap-1.5 shadow-inner">
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-xs font-bold text-slate-100 uppercase tracking-wide">{t('sidebar.proActive')}</span>
            </div>
            <div className="flex justify-between items-center text-xs text-slate-400">
              <span>{t('sidebar.creditsLabel')}</span>
              <span className="font-bold text-emerald-400">{t('sidebar.unlimitedCredits')}</span>
            </div>
          </div>
        )}

        {/* User Card */}
        <div className="flex items-center justify-between gap-3 px-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center text-white text-sm font-extrabold border border-violet-500/30 shadow-md shrink-0">
              {profile.fullName ? profile.fullName.substring(0, 2).toUpperCase() : t('sidebar.defaultInitials')}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-100 truncate leading-tight">{profile.fullName || t('sidebar.defaultUser')}</p>
              <p className="text-[11px] text-slate-500 truncate leading-none mt-0.5">{profile.email || ''}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <NotificationPanel isAdmin={profile.isAdmin} />
            {onLogout && (
              <button
                onClick={onLogout}
                className="text-[10px] font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer ml-1"
                title={t('sidebar.logoutTitle')}
              >
                {t('sidebar.logoutShort')}
              </button>
            )}
          </div>
        </div>

        {/* Footer Legal Links */}
        <div className="flex justify-between items-center px-2 mt-4 pt-3 border-t border-slate-800/40 text-[10px] text-slate-500">
          <button onClick={() => { setActiveTab('privacy'); onClose?.(); }} className="hover:text-slate-300 transition-colors">
            {t('sidebar.privacyLink')}
          </button>
          <span>•</span>
          <button onClick={() => { setActiveTab('terms'); onClose?.(); }} className="hover:text-slate-300 transition-colors">
            {t('sidebar.termsLink')}
          </button>
          <span>•</span>
          <a href="/help/" target="_blank" rel="noopener noreferrer" className="hover:text-slate-300 transition-colors flex items-center gap-1" title={t('sidebar.helpTitle')}>
            <HelpCircle className="h-3 w-3" /> {t('sidebar.helpLink')}
          </a>
          <span>•</span>
          <span className="font-semibold text-slate-600">v1.0.0</span>
        </div>
      </div>
    </aside>
  );
}
