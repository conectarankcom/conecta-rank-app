import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Radar,
  Search,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { Location } from '../utils/storage';
import { useToast } from './Toast';

interface DirectoryScannerProps {
  activeLocation: Location | null;
  isPro: boolean;
  onUpgrade: () => void;
}

type ScanStatus = 'optimized' | 'outdated' | 'missing';

interface ScanResult {
  directory: string;
  logo: string;
  status: ScanStatus;
  messageKey: 'googleOptimized' | 'bingOutdated' | 'appleMissing' | 'yelpMissing';
}

export default function DirectoryScanner({ activeLocation, isPro, onUpgrade }: DirectoryScannerProps) {
  const { t } = useTranslation();
  const { addToast } = useToast();
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'done'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [currentStepText, setCurrentStepText] = useState('');

  if (!activeLocation) {
    return (
      <div className="flex-1 p-8 flex flex-col items-center justify-center text-center">
        <h2 className="text-xl font-bold text-white mb-2">{t('scanner.noLocationTitle')}</h2>
        <p className="text-slate-400 max-w-sm">{t('scanner.noLocationDesc')}</p>
      </div>
    );
  }

  const SCAN_RESULTS: ScanResult[] = [
    {
      directory: 'Google Business Profile',
      logo: '🌐',
      status: 'optimized',
      messageKey: 'googleOptimized'
    },
    {
      directory: 'Bing Places for Business',
      logo: '🔍',
      status: 'outdated',
      messageKey: 'bingOutdated'
    },
    {
      directory: 'Apple Maps Connect',
      logo: '🗺️',
      status: 'missing',
      messageKey: 'appleMissing'
    },
    {
      directory: 'Yelp Local Search',
      logo: '⭐',
      status: 'missing',
      messageKey: 'yelpMissing'
    }
  ];

  const criticalErrorsCount = SCAN_RESULTS.filter((r) => r.status !== 'optimized').length;

  // Inicia animação do scanner
  const handleStartScan = () => {
    setScanState('scanning');
    setScanProgress(0);

    const steps = [
      { key: 'google', delay: 0 },
      { key: 'bing', delay: 1000 },
      { key: 'apple', delay: 2200 },
      { key: 'yelp', delay: 3500 },
      { key: 'consolidate', delay: 4500 }
    ];

    steps.forEach((step) => {
      setTimeout(() => {
        setCurrentStepText(t(`scanner.scanningView.steps.${step.key}`));
      }, step.delay);
    });

    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setScanState('done');
          return 100;
        }
        return prev + 2;
      });
    }, 100);
  };

  return (
    <div className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5 font-sans">
            <Radar className="h-6 w-6 text-violet-400" />
            {t('scanner.title')}
          </h2>
          <p className="text-slate-400 text-sm mt-1">{t('scanner.headerSubtitle')}</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto">
        {scanState === 'idle' ? (
          /* TELA INICIAL: IDLE */
          <div className="glass-panel p-12 rounded-2xl flex flex-col items-center justify-center text-center space-y-6">
            <div className="h-24 w-24 rounded-full bg-violet-600/10 border border-violet-500/30 flex items-center justify-center relative shadow-lg">
              <Radar className="h-10 w-10 text-violet-400 animate-pulse-slow" />
              <div className="absolute inset-0 rounded-full border border-dashed border-violet-500/20 animate-spin" style={{ animationDuration: '10s' }} />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">{t('scanner.idle.title')}</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {t('scanner.idle.description')}
              </p>
            </div>

            <button
              onClick={handleStartScan}
              className="py-3 px-8 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 border border-violet-500 text-white font-bold text-xs hover:shadow-lg hover:shadow-violet-600/20 hover:scale-102 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Search className="h-4 w-4" /> {t('scanner.idle.button')}
            </button>
          </div>
        ) : scanState === 'scanning' ? (
          /* TELA DE SCANNING */
          <div className="glass-panel p-12 rounded-2xl flex flex-col items-center justify-center text-center space-y-8 min-h-[380px]">
            {/* Animação Circular de Radar */}
            <div className="h-32 w-32 rounded-full border border-violet-500/30 bg-slate-950 relative overflow-hidden flex items-center justify-center shadow-2xl">
              <div className="radar-scan" />
              {/* Círculos concêntricos */}
              <div className="absolute h-24 w-24 rounded-full border border-violet-500/15" />
              <div className="absolute h-16 w-16 rounded-full border border-violet-500/15" />
              <Radar className="h-8 w-8 text-violet-400 z-10 animate-pulse" />
            </div>

            <div className="space-y-4 w-full max-w-sm">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-white">{t('scanner.scanningView.scanningLocation', { name: activeLocation.name })}</h4>
                <p className="text-[11px] text-violet-400 font-mono animate-pulse">{currentStepText}</p>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="h-2 w-full bg-slate-900 border border-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-600 to-cyan-400 rounded-full transition-all duration-100"
                    style={{ width: `${scanProgress}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                  <span>{t('scanner.scanningView.progressLabel')}</span>
                  <span>{scanProgress}%</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TELA DE RESULTADOS (DONE) */
          <div className="space-y-8 animate-fadeIn">
            <div className="glass-panel p-6 rounded-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white">{t('scanner.report.title')}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{t('scanner.report.subtitle', { name: activeLocation.name })}</p>
                </div>

                <span className="text-xs font-bold text-red-400 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20 flex items-center gap-1.5">
                  {t('scanner.report.criticalErrors', { count: criticalErrorsCount })}
                </span>
              </div>

              {/* Lista de Resultados dos diretórios */}
              <div className="space-y-3">
                {SCAN_RESULTS.map((res, idx) => {
                  return (
                    <div
                      key={idx}
                      className="bg-slate-950/60 border border-slate-850 rounded-xl p-4 flex items-start gap-4 hover:border-slate-800 transition-colors"
                    >
                      <div className="h-10 w-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-lg shadow-inner">
                        {res.logo}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-white">{res.directory}</h4>

                          {/* Badge de Status */}
                          <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border ${
                            res.status === 'optimized'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : res.status === 'outdated'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}>
                            {t(`scanner.report.status.${res.status}`)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-normal">{t(`scanner.report.messages.${res.messageKey}`)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Glowing Upgrade Card (Urgency Trigger) */}
            <div className="p-[1px] bg-gradient-to-r from-violet-600 via-pink-500 to-cyan-400 rounded-2xl shadow-xl shadow-violet-600/10">
              <div className="bg-slate-950 p-6 md:p-8 rounded-[15px] flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
                {/* Background decorative glows */}
                <div className="absolute -top-24 -right-24 h-48 w-48 bg-violet-600/10 blur-3xl rounded-full" />
                <div className="absolute -bottom-24 -left-24 h-48 w-48 bg-cyan-400/10 blur-3xl rounded-full" />

                <div className="space-y-3 z-10">
                  <span className="text-[10px] font-extrabold text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-full border border-violet-500/20 flex items-center gap-1.5 w-fit">
                    <Sparkles className="h-3 w-3" /> {t('scanner.upgrade.badge')}
                  </span>
                  <h3 className="text-lg font-bold text-white tracking-tight">{t('scanner.upgrade.title')}</h3>
                  <p className="text-xs text-slate-400 max-w-md">
                    {t('scanner.upgrade.description')}
                  </p>

                  <div className="flex items-center gap-4 text-xs font-semibold text-slate-300 pt-1">
                    <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-400" /> {t('scanner.upgrade.feature1')}</span>
                    <span className="flex items-center gap-1.5"><Zap className="h-4 w-4 text-cyan-400" /> {t('scanner.upgrade.feature2')}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 z-10 min-w-[200px]">
                  {!isPro ? (
                    <>
                      <button
                        onClick={onUpgrade}
                        className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 border border-violet-500 hover:shadow-lg hover:shadow-violet-600/35 text-white font-extrabold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {t('scanner.upgrade.buttonPro')} <ArrowRight className="h-4 w-4" />
                      </button>
                      <p className="text-[10px] text-slate-500 text-center font-medium">{t('scanner.upgrade.pricingHint')}</p>
                    </>
                  ) : (
                    <button
                      onClick={() => addToast('success', t('scanner.toast.syncStarted'))}
                      className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 border border-emerald-500 text-white font-extrabold text-xs hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {t('scanner.upgrade.buttonSync')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
