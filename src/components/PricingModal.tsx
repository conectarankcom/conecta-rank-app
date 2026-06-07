import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Check, Zap, Sparkles, Star, ShieldCheck, Loader, ExternalLink, CheckCircle2 } from 'lucide-react';
import { Profile } from '../utils/storage';
import { getSupabaseClient, dbOpenBillingPortal } from '../utils/supabase';
import { useToast } from './Toast';
import { trackEvent } from '../utils/monitoring';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
}

export default function PricingModal({ isOpen, onClose, profile }: PricingModalProps) {
  const { t } = useTranslation();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const { addToast } = useToast();

  if (!isOpen) return null;

  const handleSubscribe = async (priceLookupKey: string) => {
    if (!profile.id) {
      addToast('error', t('pricing.toast.loginFirst'));
      return;
    }
    setLoadingPlan(priceLookupKey);

    try {
      const supabase = getSupabaseClient();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
      const session = await supabase.auth.getSession();
      const token = session?.data?.session?.access_token;

      if (!token) {
        addToast('error', t('pricing.toast.sessionExpired'));
        return;
      }

      const functionUrl = `${supabaseUrl}/functions/v1/create-checkout-session`;
      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ priceLookupKey, userId: profile.id }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        addToast('error', t('pricing.toast.httpError', { status: response.status, text: errorText }));
        return;
      }

      const data = await response.json();
      if (!data?.url) {
        addToast('error', t('pricing.toast.invalidResponse'));
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      console.error('[Stripe] Exceção:', err);
      addToast('error', t('pricing.toast.serverError'));
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleOpenPortal = async () => {
    if (!profile.id) {
      addToast('error', t('pricing.toast.loginFirstPortal'));
      return;
    }
    setIsOpeningPortal(true);
    trackEvent('manage_subscription_clicked', { source: 'pricing_modal', userId: profile.id });
    try {
      const url = await dbOpenBillingPortal(profile.id);
      trackEvent('billing_portal_opened', { source: 'pricing_modal', userId: profile.id });
      window.location.href = url;
    } catch (err: any) {
      console.error('[Stripe Portal] Erro:', err);
      addToast('error', t('pricing.toast.portalError', { error: err.message || err }));
      setIsOpeningPortal(false);
    }
  };

  const isLoading = (key: string) => loadingPlan === key;
  const isAlreadyPro = profile.isPro && profile.stripeCustomerId;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto select-none animate-fadeIn">
      <div className="glass-panel max-w-4xl w-full border border-violet-500/20 rounded-3xl shadow-2xl relative p-6 md:p-8 my-8 max-h-[90vh] overflow-y-auto">
        
        <button 
          onClick={onClose}
          disabled={!!loadingPlan}
          className="absolute right-4.5 top-4.5 p-2 rounded-xl text-slate-500 hover:text-white bg-slate-900/60 border border-slate-800/80 hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-30"
          aria-label={t('common.close')}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-center max-w-lg mx-auto space-y-2 mb-8">
          <span className="text-[10px] font-bold text-violet-400 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/20 uppercase tracking-widest inline-flex items-center gap-1.5 animate-pulse">
            <Zap className="h-3 w-3" /> {t('pricing.premiumBadge')}
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">{t('pricing.modalTitle')}</h2>
          <p className="text-slate-400 text-xs md:text-sm">
            {t('pricing.modalSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto items-stretch">
          
          <div className="bg-slate-950/40 border border-slate-850 p-6 rounded-2xl flex flex-col justify-between space-y-6 relative group hover:border-slate-800 transition-all duration-300">
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-200">{t('pricing.starterName')}</h3>
                <p className="text-[11px] text-slate-500 mt-1">{t('pricing.starterDescModal')}</p>
              </div>
              
              <div className="flex items-baseline">
                <span className="text-3xl font-extrabold text-white">€ 0</span>
                <span className="text-xs text-slate-500 font-semibold ml-1">{t('pricing.freeForever')}</span>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-400">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-violet-400 shrink-0" />
                  <span>{t('pricing.starterF1')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-violet-400 shrink-0" />
                  <span>{t('pricing.starterF2')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-violet-400 shrink-0" />
                  <span>{t('pricing.starterF3')}</span>
                </li>
                <li className="flex items-center gap-2 text-slate-600 line-through">
                  <X className="h-4 w-4 shrink-0" />
                  <span>{t('pricing.starterF4Modal')}</span>
                </li>
                <li className="flex items-center gap-2 text-slate-600 line-through">
                  <X className="h-4 w-4 shrink-0" />
                  <span>{t('pricing.starterF5Modal')}</span>
                </li>
              </ul>
            </div>

            <button 
              type="button"
              disabled
              className="w-full py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 text-xs font-bold transition-all text-center"
            >
              {t('pricing.currentPlan')}
            </button>
          </div>

          <div className="relative bg-gradient-to-br from-violet-950/20 to-slate-950 border border-violet-500/40 p-6 rounded-2xl flex flex-col justify-between space-y-6 group hover:border-violet-500/60 shadow-xl shadow-violet-600/5 transition-all duration-300">
            <span className="absolute -top-3.5 right-6 bg-gradient-to-r from-violet-600 to-indigo-600 border border-violet-500 text-white rounded-full px-3 py-1 text-[9px] font-extrabold flex items-center gap-1 shadow animate-pulse">
              <Sparkles className="h-3 w-3" /> {t('pricing.proRecommended')}
            </span>
            
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2.5">
                  {t('pricing.proNameFull')}
                  <span className="text-[9px] bg-violet-500/20 border border-violet-500/30 text-violet-400 font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    {t('pricing.proBadgeNoLimits')}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">{t('pricing.proDescModal')}</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline">
                  <span className="text-3xl font-extrabold text-white">€ 29</span>
                  <span className="text-xs text-slate-400 font-semibold ml-1">{t('pricing.proMonth')}</span>
                </div>
                <div className="text-[10px] text-slate-500 font-medium">
                  {t('pricing.proAnnualCta', { price: '€ 239' })}
                </div>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span className="font-bold text-white">{t('pricing.proF1')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{t('pricing.proF2')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{t('pricing.proF3Modal')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{t('pricing.proF4Modal')}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{t('pricing.proF5')}</span>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              {isAlreadyPro ? (
                <>
                  <div className="w-full py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
                    <CheckCircle2 className="h-4 w-4" /> {t('pricing.activePlanPro')}
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenPortal}
                    disabled={isOpeningPortal}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px] font-bold hover:scale-102 transition-all cursor-pointer text-center block disabled:opacity-60 disabled:cursor-wait flex items-center justify-center gap-2"
                  >
                    {isOpeningPortal ? <Loader className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
                    {isOpeningPortal ? t('pricing.stripeOpening') : t('pricing.stripeManage')}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleSubscribe('pro_monthly')}
                    disabled={!!loadingPlan}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 border border-violet-500 text-white text-xs font-bold hover:shadow-lg hover:shadow-violet-600/20 hover:scale-102 transition-all cursor-pointer text-center block disabled:opacity-60 disabled:cursor-wait flex items-center justify-center gap-2"
                  >
                    {isLoading('pro_monthly') ? <Loader className="h-4 w-4 animate-spin" /> : null}
                    {isLoading('pro_monthly') ? t('pricing.redirecting') : t('pricing.subscribeProMonthly')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubscribe('pro_annual')}
                    disabled={!!loadingPlan}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px] font-bold hover:scale-102 transition-all cursor-pointer text-center block disabled:opacity-60 disabled:cursor-wait flex items-center justify-center gap-2"
                  >
                    {isLoading('pro_annual') ? <Loader className="h-4 w-4 animate-spin" /> : null}
                    {isLoading('pro_annual') ? t('pricing.redirecting') : t('pricing.subscribeAnnual', { price: '€ 239' })}
                  </button>
                </>
              )}
            </div>
          </div>

        </div>

        <div className="mt-8 border-t border-slate-800/80 pt-6 text-center space-y-3">
          <div className="flex items-center justify-center gap-4 text-[10px] text-slate-500 uppercase tracking-wider font-mono">
            <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> {t('pricing.secureStripe')}</span>
            <span>•</span>
            <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 text-amber-500" /> {t('pricing.guarantee7d')}</span>
          </div>
          
          <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl max-w-md mx-auto text-left space-y-1.5">
            <p className="text-[10px] font-bold text-violet-400 uppercase font-sans">💡 {t('pricing.checkoutFlowTitle')}</p>
            <p className="text-[10px] text-slate-400 leading-normal font-sans">
              {t('pricing.checkoutFlowBody')}
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
