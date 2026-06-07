import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Settings as SettingsIcon,
  Trash2,
  Plus,
  Building,
  Download,
  ShieldAlert,
  AlertTriangle,
  FileJson,
  CreditCard,
  ExternalLink,
  Calendar,
  CheckCircle2,
  Loader2,
  Sparkles
} from 'lucide-react';
import { storageService, AppSettings, Location, Profile } from '../utils/storage';
import { dbAddLocation, dbExportUserData, dbDeleteAccount, dbOpenBillingPortal } from '../utils/supabase';
import { trackEvent, captureError } from '../utils/monitoring';
import { useToast } from './Toast';
import ConfirmDialog from './ConfirmDialog';

interface SettingsProps {
  settings: AppSettings;
  locations: Location[];
  profile: Profile;
  onRefreshSettings: () => void;
  onRefreshLocations: () => void;
  onRefreshDatabase: () => void;
  onResetOnboarding?: () => void;
  onAccountDeleted?: () => void;
}

export default function Settings({ settings, locations, profile, onRefreshSettings, onRefreshLocations, onRefreshDatabase, onResetOnboarding, onAccountDeleted }: SettingsProps) {
  const { t, i18n } = useTranslation();
  const { addToast } = useToast();
  // Config Supabase
  const [supabaseUrl, setSupabaseUrl] = useState(settings.supabaseUrl || '');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(settings.supabaseAnonKey || '');
  const [isSupabaseKeyVisible, setIsSupabaseKeyVisible] = useState(false);

  // Nova Empresa
  const [isAddingLocation, setIsAddingLocation] = useState(false);
  const [locName, setLocName] = useState('');
  const [locAddress, setLocAddress] = useState('');
  const [locLat, setLocLat] = useState(38.7223);
  const [locLng, setLocLng] = useState(-9.1393);
  const [locZip, setLocZip] = useState('');
  const [locCity, setLocCity] = useState('');
  const [locCountry, setLocCountry] = useState('PRT');
  const [locWebsite, setLocWebsite] = useState('');
  const [locPhone, setLocPhone] = useState('');

  // Eliminação de Conta (LGPD/RGPD)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Stripe Customer Portal
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);

  // Confirmação de reset da base de dados local
  const [isResetDbDialogOpen, setIsResetDbDialogOpen] = useState(false);
  const [isResettingDb, setIsResettingDb] = useState(false);

  // Reset do tutorial de onboarding
  const [isResettingOnboarding, setIsResettingOnboarding] = useState(false);

  // Carrega rascunho de nova empresa do localStorage ao montar
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem('conecta_rank_location_draft');
      if (saved) {
        const draft = JSON.parse(saved);
        if (draft.locName) setLocName(draft.locName);
        if (draft.locAddress) setLocAddress(draft.locAddress);
        if (draft.locLat) setLocLat(Number(draft.locLat));
        if (draft.locLng) setLocLng(Number(draft.locLng));
        if (draft.locZip) setLocZip(draft.locZip);
        if (draft.locCity) setLocCity(draft.locCity);
        if (draft.locCountry) setLocCountry(draft.locCountry);
        if (draft.locWebsite) setLocWebsite(draft.locWebsite);
        if (draft.locPhone) setLocPhone(draft.locPhone);
        setIsAddingLocation(true);
      }
    } catch (e) {
      console.warn('Erro ao carregar rascunho de localidade:', e);
    }
  }, []);

  // Salva o rascunho automaticamente a cada alteração
  React.useEffect(() => {
    if (locName.trim() || locAddress.trim() || locWebsite.trim() || locPhone.trim()) {
      const draft = { locName, locAddress, locLat, locLng, locZip, locCity, locCountry, locWebsite, locPhone };
      localStorage.setItem('conecta_rank_location_draft', JSON.stringify(draft));
    } else {
      localStorage.removeItem('conecta_rank_location_draft');
    }
  }, [locName, locAddress, locLat, locLng, locZip, locCity, locCountry, locWebsite, locPhone]);

  // Função auxiliar para limpar rascunho e resetar campos
  const clearDraft = () => {
    localStorage.removeItem('conecta_rank_location_draft');
    setLocName('');
    setLocAddress('');
    setLocLat(38.7223);
    setLocLng(-9.1393);
    setLocZip('');
    setLocCity('');
    setLocCountry('PRT');
    setLocWebsite('');
    setLocPhone('');
    setIsAddingLocation(false);
  };

  // Salva configurações da API
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { supabaseUrl: supabaseUrl.trim(), supabaseAnonKey: supabaseAnonKey.trim() };
    storageService.saveSettings(updated as any);
    onRefreshSettings();
    addToast('success', t('settings.toast.configSaved'));
  };

  // Cadastra nova empresa
  const handleAddLocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locName.trim() || !locAddress.trim()) {
      addToast('warning', t('settings.toast.nameAddrRequired'));
      return;
    }

    const newLoc: Location = {
      id: 'loc_' + Math.random().toString(36).substring(2, 9),
      userId: profile.id || 'usr_1',
      googleId: 'g_cust_' + Math.random().toString(36).substring(2, 9),
      name: locName.trim(),
      address: locAddress.trim(),
      latitude: Number(locLat),
      longitude: Number(locLng),
      zipCode: locZip.trim(),
      city: locCity.trim() || 'Lisboa',
      country: locCountry.trim() || 'PRT',
      website: locWebsite.trim(),
      phone: locPhone.trim()
    };

    dbAddLocation(newLoc).then(() => {
      trackEvent('location_created', { locationId: newLoc.id });
      onRefreshLocations();
      clearDraft();
      addToast('success', t('settings.toast.locationCreated', { name: newLoc.name }));
    }).catch((err) => {
      console.error('Erro ao cadastrar localidade no Supabase:', err);
      captureError(err, { context: 'add_location' });
      addToast('error', t('settings.toast.locationError', { error: err.message || err }));
    });
  };

  const handleResetDb = () => setIsResetDbDialogOpen(true);

  const handleConfirmResetDb = () => {
    setIsResettingDb(true);
    try {
      storageService.resetDatabase();
      onRefreshDatabase();
      addToast('success', t('settings.toast.dbReset'));
      setIsResetDbDialogOpen(false);
    } finally {
      setIsResettingDb(false);
    }
  };

  const handleResetOnboarding = () => {
    if (!profile.id) {
      addToast('warning', t('settings.toast.userNotIdentified'));
      return;
    }
    setIsResettingOnboarding(true);
    try {
      localStorage.removeItem(`conecta-rank-onboarding:${profile.id}`);
      onResetOnboarding?.();
      addToast('success', t('settings.toast.onboardingReset'));
    } catch (err) {
      console.error('Erro ao reiniciar tutorial:', err);
      addToast('error', t('settings.toast.onboardingResetError'));
    } finally {
      setIsResettingOnboarding(false);
    }
  };

  const handleExportData = async () => {
    if (!profile.id) {
      addToast('warning', t('settings.toast.userNotIdentified'));
      return;
    }
    setIsExporting(true);
    try {
      const data = await dbExportUserData(profile.id);
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `conectarank-export-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      addToast('success', t('settings.toast.dataExported'));
      trackEvent('data_exported', { userId: profile.id });
    } catch (err: any) {
      console.error('Erro ao exportar dados:', err);
      captureError(err, { context: 'data_export' });
      addToast('error', t('settings.toast.dataExportError', { error: err.message || err }));
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenBillingPortal = async () => {
    if (!profile.id) {
      addToast('warning', t('settings.toast.userNotIdentified'));
      return;
    }
    setIsOpeningPortal(true);
    trackEvent('manage_subscription_clicked', { userId: profile.id });
    try {
      const url = await dbOpenBillingPortal(profile.id);
      trackEvent('billing_portal_opened', { userId: profile.id });
      window.location.href = url;
    } catch (err: any) {
      console.error('Erro ao abrir portal de faturação:', err);
      captureError(err, { context: 'billing_portal_open' });
      addToast('error', t('settings.toast.billingPortalError', { error: err.message || err }));
      setIsOpeningPortal(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!profile.id) {
      addToast('warning', t('settings.toast.userNotIdentified'));
      return;
    }
    setIsDeleting(true);
    try {
      await dbDeleteAccount(profile.id);
      storageService.resetDatabase();
      trackEvent('account_deleted', { userId: profile.id });
      addToast('success', t('settings.toast.accountDeleted'));
      setIsDeleteModalOpen(false);
      setTimeout(() => onAccountDeleted?.(), 1500);
    } catch (err: any) {
      console.error('Erro ao eliminar conta:', err);
      captureError(err, { context: 'account_deletion' });
      addToast('error', t('settings.toast.accountDeleteError', { error: err.message || err }));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5 font-sans">
            <SettingsIcon className="h-6 w-6 text-violet-400" />
            {profile.isAdmin ? t('settings.titleAdmin') : t('settings.title')}
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            {profile.isAdmin ? t('settings.subtitleAdmin') : t('settings.subtitle')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Bloco 1: Configuração Supabase (apenas admin) */}
        {profile.isAdmin ? (
          <div className="glass-panel p-6 rounded-2xl space-y-6 self-start" data-testid="supabase-config-admin">
            <h3 className="text-base font-bold text-white border-b border-slate-800/60 pb-3 flex items-center gap-2">
              <SettingsIcon className="h-4.5 w-4.5 text-violet-400" />
              {t('settings.supabaseTitle')}
              <span className="ml-auto text-[9px] font-mono text-violet-300 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 rounded">
                {t('common.admin')}
              </span>
            </h3>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('settings.supabaseUrlLabel')}</label>
                <input
                  type="text"
                  placeholder="https://your-project-id.supabase.co"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('settings.supabaseKeyLabel')}</label>
                <div className="relative">
                  <input
                    type={isSupabaseKeyVisible ? 'text' : 'password'}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    value={supabaseAnonKey}
                    onChange={(e) => setSupabaseAnonKey(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setIsSupabaseKeyVisible(!isSupabaseKeyVisible)}
                    className="absolute right-3 top-2.5 text-[10px] font-bold text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {isSupabaseKeyVisible ? t('common.hide') : t('common.show')}
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="flex flex-col gap-1 text-[9px] font-mono text-slate-500">
                  <span className="flex items-center gap-1">
                    Supabase: {supabaseUrl.trim() && supabaseAnonKey.trim() ? (
                      <span className="text-emerald-400 font-bold">{t('settings.supabaseConnected')}</span>
                    ) : (
                      <span className="text-amber-400 font-bold">{t('settings.supabaseLocalMode')}</span>
                    )}
                  </span>
                </div>
                <button
                  type="submit"
                  className="py-2.5 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs transition-all cursor-pointer w-full sm:w-auto"
                >
                  {t('settings.saveSettings')}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="glass-panel p-6 rounded-2xl space-y-3 self-start border border-slate-800/60">
            <div className="flex items-center gap-2 text-slate-500">
              <ShieldAlert className="h-4 w-4" />
              <h3 className="text-sm font-bold text-slate-300">{t('settings.techConfigTitle')}</h3>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {t('settings.techConfigBody')}
            </p>
            <p className="text-[10px] text-slate-600">
              {t('settings.statusLabel')} {supabaseUrl.trim() && supabaseAnonKey.trim() ? (
                <span className="text-emerald-400 font-bold">{t('settings.supabaseConnected')}</span>
              ) : (
                <span className="text-amber-400 font-bold">{t('settings.statusOperator')}</span>
              )}
            </p>
          </div>
        )}

        {/* Bloco 2: Gestão de Locais */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Building className="h-4.5 w-4.5 text-violet-400" />
              {t('settings.locationsTitle')}
            </h3>
            <button
              onClick={() => setIsAddingLocation(!isAddingLocation)}
              className="text-xs font-bold text-violet-400 hover:text-white flex items-center gap-1 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> {t('settings.addLocation')}
            </button>
          </div>

          {isAddingLocation && (
            <form onSubmit={handleAddLocationSubmit} className="bg-slate-950 border border-slate-850 p-4 rounded-xl space-y-4 animate-fadeIn">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">{t('settings.newLocationForm')}</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase">{t('settings.fieldName')}</label>
                  <input
                    type="text"
                    required
                    placeholder={t('settings.fieldNamePlaceholder')}
                    value={locName}
                    onChange={(e) => setLocName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase">{t('settings.fieldPhone')}</label>
                  <input
                    type="text"
                    placeholder={t('settings.fieldPhonePlaceholder')}
                    value={locPhone}
                    onChange={(e) => setLocPhone(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-500 uppercase">{t('settings.fieldAddress')}</label>
                <input
                  type="text"
                  required
                  placeholder={t('settings.fieldAddressPlaceholder')}
                  value={locAddress}
                  onChange={(e) => setLocAddress(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase">{t('settings.fieldCity')}</label>
                  <input
                    type="text"
                    placeholder="Lisboa"
                    value={locCity}
                    onChange={(e) => setLocCity(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase">{t('settings.fieldCountry')}</label>
                  <input
                    type="text"
                    placeholder="PRT"
                    value={locCountry}
                    onChange={(e) => setLocCountry(e.target.value.toUpperCase())}
                    maxLength={3}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase">{t('settings.fieldZip')}</label>
                  <input
                    type="text"
                    placeholder="1400-206"
                    value={locZip}
                    onChange={(e) => setLocZip(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase">{t('settings.fieldLat')}</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={locLat}
                    onChange={(e) => setLocLat(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase">{t('settings.fieldLng')}</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={locLng}
                    onChange={(e) => setLocLng(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase">{t('settings.fieldWebsite')}</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={locWebsite}
                    onChange={(e) => setLocWebsite(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 text-[10px] font-bold pt-2">
                <button
                  type="button"
                  onClick={clearDraft}
                  className="py-2 px-4 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-white"
                >
                  {t('settings.confirmRegister')}
                </button>
              </div>
            </form>
          )}

          <div className="flex-grow space-y-2 max-h-60 overflow-y-auto pr-1">
            {locations.map((loc) => (
              <div 
                key={loc.id} 
                className="bg-slate-950/40 border border-slate-850 p-3.5 rounded-xl flex items-center justify-between"
              >
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-slate-100 truncate">{loc.name}</h4>
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">{loc.address}</p>
                </div>
                <span className="text-[9px] font-mono text-slate-400 font-semibold px-2 py-0.5 rounded bg-slate-900 border border-slate-850">
                  {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                </span>
              </div>
            ))}
          </div>

          {profile.isAdmin && (
            <div className="pt-4 border-t border-slate-800 mt-auto flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">{t('settings.resetFactoryLabel')}</span>
              <button
                onClick={handleResetDb}
                className="py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/25 hover:bg-red-500 hover:text-white text-red-400 font-bold text-[10px] transition-all cursor-pointer flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" /> {t('settings.resetDb')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bloco 2.6: Experiência */}
      <div className="glass-panel p-6 rounded-2xl border border-cyan-500/20 space-y-4">
        <div className="border-b border-slate-800/60 pb-3 flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-cyan-400" />
          <h3 className="text-base font-bold text-white">{t('settings.experienceTitle')}</h3>
          <span className="ml-auto text-[9px] font-mono text-slate-500 font-bold uppercase tracking-wider">{t('settings.experienceBadge')}</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-200">{t('settings.tutorialTitle')}</p>
            <p className="text-[11px] text-slate-400 leading-relaxed mt-1 max-w-2xl">
              {t('settings.tutorialBody')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetOnboarding}
            disabled={isResettingOnboarding || !profile.id}
            className="shrink-0 w-full sm:w-auto py-2.5 px-5 rounded-xl bg-cyan-600/15 border border-cyan-500/30 hover:bg-cyan-600 hover:text-white text-cyan-300 font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isResettingOnboarding ? t('settings.tutorialResetting') : t('settings.tutorialShowAgain')}
          </button>
        </div>
      </div>

      {/* Bloco 2.5: Subscrição Stripe */}
      {profile.stripeCustomerId && (
        <div className="glass-panel p-6 rounded-2xl border border-violet-500/20 space-y-5">
          <div className="border-b border-slate-800/60 pb-3 flex items-center gap-2">
            <CreditCard className="h-4.5 w-4.5 text-violet-400" />
            <h3 className="text-base font-bold text-white">{t('settings.stripeTitle')}</h3>
            <span className="ml-auto text-[9px] font-mono text-slate-500 font-bold uppercase tracking-wider">{t('settings.stripeBadge')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">{t('settings.currentPlan')}</span>
              <p className="text-base font-extrabold text-white flex items-center gap-1.5">
                {profile.isPro ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    {t('settings.planPro')}
                  </>
                ) : (
                  <span className="text-slate-500">{t('settings.planStarter')}</span>
                )}
              </p>
              {profile.stripeSubscriptionStatus && (
                <p className="text-[10px] text-slate-500 font-mono">
                  {t('settings.statusLabel')}: {profile.stripeSubscriptionStatus}
                </p>
              )}
            </div>

            <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">{t('settings.nextBilling')}</span>
              <p className="text-sm font-bold text-white flex items-center gap-1.5">
                {profile.stripeCurrentPeriodEnd ? (
                  <>
                    <Calendar className="h-3.5 w-3.5 text-violet-400" />
                    {new Date(profile.stripeCurrentPeriodEnd).toLocaleDateString(i18n.language === 'pt-PT' ? 'pt-PT' : i18n.language === 'es-ES' ? 'es-ES' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </>
                ) : (
                  <span className="text-slate-500 text-xs font-normal">—</span>
                )}
              </p>
            </div>

            <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">{t('settings.customerId')}</span>
              <p className="text-[11px] font-mono text-slate-400 truncate" title={profile.stripeCustomerId}>
                {profile.stripeCustomerId}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
            <p className="text-[11px] text-slate-400 leading-relaxed max-w-2xl">
              {t('settings.stripeBody')}
            </p>
            <button
              type="button"
              onClick={handleOpenBillingPortal}
              disabled={isOpeningPortal}
              className="shrink-0 w-full sm:w-auto py-2.5 px-5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-wait shadow-lg shadow-violet-900/30"
            >
              {isOpeningPortal ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t('settings.stripeOpening')}
                </>
              ) : (
                <>
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t('settings.stripeManage')}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Bloco 3: Conta e Privacidade */}
      <div className="glass-panel p-6 rounded-2xl border border-rose-500/20 space-y-6">
        <div className="border-b border-slate-800/60 pb-3 flex items-center gap-2">
          <ShieldAlert className="h-4.5 w-4.5 text-rose-400" />
          <h3 className="text-base font-bold text-white">{t('settings.privacyTitle')}</h3>
          <span className="ml-auto text-[9px] font-mono text-slate-500 font-bold uppercase tracking-wider">LGPD / RGPD</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FileJson className="h-4 w-4 text-cyan-400" />
              <h4 className="text-sm font-bold text-white">{t('settings.exportTitle')}</h4>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {t('settings.exportBody')}
            </p>
            <button
              type="button"
              onClick={handleExportData}
              disabled={isExporting || !profile.id}
              className="w-full py-2.5 px-4 rounded-lg bg-cyan-600/15 border border-cyan-500/30 hover:bg-cyan-600 hover:text-white text-cyan-300 font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <>
                  <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {t('settings.exportLoading')}
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" /> {t('settings.exportButton')}
                </>
              )}
            </button>
          </div>

          <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              <h4 className="text-sm font-bold text-white">{t('settings.deleteTitle')}</h4>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {t('settings.deleteBody')}
            </p>
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              disabled={!profile.id}
              className="w-full py-2.5 px-4 rounded-lg bg-rose-600/15 border border-rose-500/30 hover:bg-rose-600 hover:text-white text-rose-300 font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="h-3.5 w-3.5" /> {t('settings.deleteButton')}
            </button>
          </div>
        </div>
      </div>

      {/* Reset DB Modal */}
      <ConfirmDialog
        open={isResetDbDialogOpen}
        title={t('settings.resetDbTitle')}
        message={t('settings.resetDbMessage')}
        confirmLabel={t('settings.resetDbConfirm')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        isLoading={isResettingDb}
        onConfirm={handleConfirmResetDb}
        onCancel={() => setIsResetDbDialogOpen(false)}
      />

      {/* Delete Account Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="glass-panel p-6 rounded-2xl max-w-md w-full border border-rose-500/30 shadow-2xl">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="h-5 w-5 text-rose-400" />
              <h3 className="text-base font-bold text-white">{t('settings.deleteModalTitle')}</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              {t('settings.deleteModalBody1')} <strong className="text-rose-300">{t('settings.deleteModalIrreversible')}</strong>. {t('settings.deleteModalBody2')}
            </p>
            <ul className="text-[11px] text-slate-400 space-y-1 mb-4 ml-4 list-disc">
              <li>{t('settings.deleteItem1')}</li>
              <li>{t('settings.deleteItem2')}</li>
              <li>{t('settings.deleteItem3')}</li>
              <li>{t('settings.deleteItem4')}</li>
              <li>{t('settings.deleteItem5')}</li>
            </ul>
            <p className="text-xs text-slate-300 mb-2 font-semibold">
              {t('settings.deleteModalTypePrompt')} <code className="px-1.5 py-0.5 rounded bg-slate-900 text-rose-300 font-mono">{t('settings.deleteMagicWord')}</code> {t('settings.deleteModalBelow')}
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={t('settings.deleteMagicWord')}
              autoComplete="off"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500 font-mono mb-4"
            />
            <div className="flex justify-end gap-3 text-xs font-bold">
              <button
                type="button"
                onClick={() => { setIsDeleteModalOpen(false); setDeleteConfirmText(''); }}
                disabled={isDeleting}
                className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 disabled:opacity-50 cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeleting || deleteConfirmText !== t('settings.deleteMagicWord')}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {t('settings.deleteModalLoading')}
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" /> {t('settings.deleteModalConfirm')}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
