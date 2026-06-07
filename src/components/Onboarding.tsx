import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  MapPin,
  Target,
  Check,
  Building2,
  Tag,
  Star,
  Image,
  Clock,
  Code2,
  Search,
  type LucideIcon
} from 'lucide-react';
import { trackEvent } from '../utils/monitoring';

interface OnboardingProps {
  userId: string;
  hasLocations: boolean;
  onCreateLocation: () => void;
  onGoToDashboard: () => void;
}

const STORAGE_KEY_PREFIX = 'conecta-rank-onboarding:';
const TOTAL_STEPS = 3;

const FACTOR_KEYS = [
  { icon: Building2, labelKey: 'onboarding.factors.nap', descKey: 'onboarding.factors.napDesc' },
  { icon: Tag, labelKey: 'onboarding.factors.keywords', descKey: 'onboarding.factors.keywordsDesc' },
  { icon: Search, labelKey: 'onboarding.factors.categories', descKey: 'onboarding.factors.categoriesDesc' },
  { icon: Image, labelKey: 'onboarding.factors.photos', descKey: 'onboarding.factors.photosDesc' },
  { icon: Star, labelKey: 'onboarding.factors.reviews', descKey: 'onboarding.factors.reviewsDesc' },
  { icon: Clock, labelKey: 'onboarding.factors.hours', descKey: 'onboarding.factors.hoursDesc' },
  { icon: Code2, labelKey: 'onboarding.factors.schema', descKey: 'onboarding.factors.schemaDesc' }
] as const;

export default function Onboarding({ userId, hasLocations, onCreateLocation, onGoToDashboard }: OnboardingProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!userId) return;
    const seen = localStorage.getItem(`${STORAGE_KEY_PREFIX}${userId}`);
    if (seen) return;
    setVisible(true);
    trackEvent('onboarding_started', { userId });
  }, [userId]);

  if (!visible) return null;

  const handleNext = () => {
    trackEvent('onboarding_step_completed', { step: step + 1, totalSteps: TOTAL_STEPS });
    if (step + 1 >= TOTAL_STEPS) {
      handleComplete('finished');
    } else {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleComplete = (how: 'finished' | 'skipped' | 'cta') => {
    localStorage.setItem(
      `${STORAGE_KEY_PREFIX}${userId}`,
      JSON.stringify({
        completedAt: new Date().toISOString(),
        how,
        stepReached: step + 1
      })
    );
    if (how === 'skipped') {
      trackEvent('onboarding_skipped', { userId, atStep: step + 1 });
    } else if (how === 'finished') {
      trackEvent('onboarding_completed', { userId, hadLocations: hasLocations });
    }
    setVisible(false);
  };

  const handleSkip = () => handleComplete('skipped');

  const handleCTA = () => {
    const action = hasLocations ? 'go_dashboard' : 'create_location';
    trackEvent('onboarding_cta_clicked', { userId, step: step + 1, action });
    handleComplete('cta');
    if (hasLocations) onGoToDashboard();
    else onCreateLocation();
  };

  const isLastStep = step === TOTAL_STEPS - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        <button
          onClick={handleSkip}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all z-10 cursor-pointer"
          aria-label={t('common.close')}
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex gap-1.5 px-8 pt-6">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-all duration-500 ${
                i <= step ? 'bg-gradient-to-r from-violet-500 to-cyan-500' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        <div className="px-8 pt-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          {t('onboarding.stepCounter', { current: step + 1, total: TOTAL_STEPS })}
        </div>

        <div className="px-8 pb-2 pt-4 min-h-[420px]">
          {step === 0 && <Step1 />}
          {step === 1 && <Step2 />}
          {step === 2 && <Step3 hasLocations={hasLocations} />}
        </div>

        <div className="px-8 py-5 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between gap-3">
          <button
            onClick={handleBack}
            disabled={step === 0}
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            {t('onboarding.previous')}
          </button>

          <button
            onClick={handleSkip}
            className="text-xs font-semibold text-slate-500 hover:text-slate-300 transition-all cursor-pointer"
          >
            {t('onboarding.skip')}
          </button>

          {isLastStep ? (
            <button
              onClick={handleCTA}
              className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 rounded-xl shadow-lg shadow-emerald-900/30 transition-all cursor-pointer"
            >
              {hasLocations ? (
                <>
                  {t('onboarding.goToDashboard')}
                  <ChevronRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <Target className="h-4 w-4" />
                  {t('onboarding.createFirstLocation')}
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 rounded-xl shadow-lg shadow-violet-900/30 transition-all cursor-pointer"
            >
              {t('onboarding.next')}
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Step1() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center text-center">
      <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center mb-6 shadow-2xl shadow-violet-900/50">
        <Sparkles className="h-10 w-10 text-white" />
      </div>
      <h2 className="text-3xl font-extrabold text-white mb-3">{t('onboarding.step1.title')}</h2>
      <p className="text-slate-400 text-base max-w-md leading-relaxed">
        {t('onboarding.step1.description')}
      </p>
      <div className="grid grid-cols-3 gap-3 mt-8 w-full max-w-md">
        <Pill icon={MapPin} label={t('onboarding.pill1')} />
        <Pill icon={Sparkles} label={t('onboarding.pill2')} />
        <Pill icon={Check} label={t('onboarding.pill3')} />
      </div>
    </div>
  );
}

function Step2() {
  const { t } = useTranslation();
  return (
    <div>
      <div className="flex items-center gap-4 mb-5">
        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center shrink-0 shadow-lg shadow-cyan-900/30">
          <MapPin className="h-7 w-7 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-extrabold text-white">{t('onboarding.step2.title')}</h2>
          <p className="text-slate-400 text-sm">{t('onboarding.step2.subtitle')}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {FACTOR_KEYS.map((f, i) => {
          const Icon = f.icon;
          return (
            <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/50 border border-slate-800">
              <div className="h-9 w-9 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4 text-violet-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white">{t(f.labelKey)}</p>
                <p className="text-xs text-slate-400 leading-snug">{t(f.descKey)}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Step3({ hasLocations }: { hasLocations: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center text-center">
      <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center mb-6 shadow-2xl shadow-emerald-900/50">
        <Target className="h-10 w-10 text-white" />
      </div>
      <h2 className="text-3xl font-extrabold text-white mb-3">
        {hasLocations ? t('onboarding.step3.titleHas') : t('onboarding.step3.titleMissing')}
      </h2>
      <p className="text-slate-400 text-base max-w-md leading-relaxed">
        {hasLocations ? t('onboarding.step3.descHas') : t('onboarding.step3.descMissing')}
      </p>
      <div className="mt-8 p-4 rounded-2xl bg-slate-950/60 border border-slate-800 max-w-md w-full">
        <div className="flex items-start gap-3 text-left">
          <div className="h-8 w-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-300">{t('onboarding.privacyTitle')}</p>
            <p className="text-xs text-slate-400 leading-relaxed mt-1">
              {t('onboarding.privacyBody')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Pill({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-950/50 border border-slate-800">
      <Icon className="h-5 w-5 text-violet-400" />
      <span className="text-[11px] font-bold text-slate-300 text-center leading-tight">{label}</span>
    </div>
  );
}
