import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  MessageSquare, 
  Sparkles, 
  Send, 
  CheckCircle, 
  UserCheck,
  EyeOff,
  Languages
} from 'lucide-react';
import { generateAiReviewReply, translateReview, TargetLanguage } from '../utils/mockData';
import { Review, Location, Profile } from '../utils/storage';
import { dbDeductCredit, dbUpdateReview } from '../utils/supabase';
import { trackEvent } from '../utils/monitoring';
import { useToast } from './Toast';
import EmptyState from './EmptyState';

interface ReviewsReplyProps {
  activeLocation: Location | null;
  reviews: Review[];
  profile: Profile;
  onNavigateToTab: (tab: string) => void;
  onRefreshReviews: () => void;
}

export default function ReviewsReply({ activeLocation, reviews, profile, onNavigateToTab, onRefreshReviews }: ReviewsReplyProps) {
  const { t } = useTranslation();
  const { addToast } = useToast();
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyEn, setReplyEn] = useState('');
  const [replyEs, setReplyEs] = useState('');
  const [translateEn, setTranslateEn] = useState(false);
  const [translateEs, setTranslateEs] = useState(false);
  const [activeEditLang, setActiveEditLang] = useState<'pt' | 'en' | 'es'>('pt');

  const locationReviews = activeLocation ? reviews.filter(r => r.locationId === activeLocation.id) : [];
  const pendingReviews = locationReviews.filter(r => r.status === 'pending');
  const selectedReview = locationReviews.find(r => r.id === selectedReviewId) || null;

  // Seleciona automaticamente a primeira review pendente no mount ou troca de localidade
  useEffect(() => {
    if (!activeLocation) {
      setSelectedReviewId(null);
      setReplyText('');
      setReplyEn('');
      setReplyEs('');
      return;
    }
    if (pendingReviews.length > 0) {
      setSelectedReviewId(pendingReviews[0].id);
      setReplyText(pendingReviews[0].aiResponse || '');
      setReplyEn(pendingReviews[0].aiResponseEn || '');
      setReplyEs(pendingReviews[0].aiResponseEs || '');
    } else if (locationReviews.length > 0) {
      setSelectedReviewId(locationReviews[0].id);
      setReplyText(locationReviews[0].aiResponse || '');
      setReplyEn(locationReviews[0].aiResponseEn || '');
      setReplyEs(locationReviews[0].aiResponseEs || '');
    } else {
      setSelectedReviewId(null);
      setReplyText('');
      setReplyEn('');
      setReplyEs('');
    }
  }, [activeLocation?.id, reviews.length]);

  if (!activeLocation) {
    return (
      <EmptyState
        icon={MessageSquare}
        title={t('reviews.noLocationTitle')}
        description={t('reviews.noLocationDesc')}
        actionLabel={t('common.next')}
        onAction={() => onNavigateToTab('settings')}
      />
    );
  }

  // Handler para selecionar a review e carregar dados
  const handleSelectReview = (rev: Review) => {
    setSelectedReviewId(rev.id);
    setReplyText(rev.aiResponse || '');
    setReplyEn(rev.aiResponseEn || '');
    setReplyEs(rev.aiResponseEs || '');
  };

  // Aciona a IA (OpenAI / Local Simulation) para gerar a resposta humana
  const handleGenerateReply = async () => {
    // 💡 Gestão de Créditos: Bloqueio e Redirecionamento se créditos esgotados
    if (!profile.isPro && profile.credits <= 0) {
      addToast('error', t('reviews.validation.noCredits'));
      onNavigateToTab('scanner');
      return;
    }

    if (!selectedReview) return;
    
    setIsGenerating(true);
    try {
      const response = await generateAiReviewReply(selectedReview.comment, selectedReview.rating, activeLocation.name);
      setReplyText(response);
      setReplyEn('');
      setReplyEs('');

      trackEvent('review_reply_generated', {
        locationId: activeLocation.id,
        rating: selectedReview.rating,
        translateEn,
        translateEs
      });
      
      // 💡 Subtrai 1 crédito da conta e sincroniza com o banco Supabase
      await dbDeductCredit(profile);
      onRefreshReviews();
    } catch (err) {
      console.error(err);
      addToast('error', t('reviews.validation.generationError'));
    } finally {
      setIsGenerating(false);
    }

    if (translateEn || translateEs) {
      setIsTranslating(true);
      const targets: { code: TargetLanguage; set: (v: string) => void }[] = [];
      if (translateEn) targets.push({ code: 'en', set: setReplyEn });
      if (translateEs) targets.push({ code: 'es', set: setReplyEs });

      for (const target of targets) {
        try {
          const translated = await translateReview(replyText, target.code);
          target.set(translated);
        } catch (err) {
          console.error(`[Review translation ${target.code}] Erro:`, err);
        }
      }
      setIsTranslating(false);
    }
  };

  // Envia a resposta final para o Google GBP
  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReview) return;
    if (!replyText.trim()) {
      addToast('warning', t('reviews.emptyMessage'));
      return;
    }

    dbUpdateReview(selectedReview.id, {
      status: 'replied',
      aiResponse: replyText.trim(),
      aiResponseEn: replyEn.trim() || undefined,
      aiResponseEs: replyEs.trim() || undefined
    }).then(() => {
      onRefreshReviews();
      const langCount = 1 + (replyEn.trim() ? 1 : 0) + (replyEs.trim() ? 1 : 0);
      if (langCount > 1) {
        addToast('success', t('reviews.validation.savedWithTranslations', { count: langCount }));
      } else {
        addToast('success', t('reviews.validation.sendSuccess'));
      }
    }).catch((err) => {
      console.error("Erro ao enviar resposta no Supabase:", err);
      addToast('error', `${t('reviews.validation.sendError')}: ${err.message || err}`);
    });
  };

  // Ignorar review na fila
  const handleIgnoreReview = (id: string) => {
    dbUpdateReview(id, { status: 'ignored' }).then(() => {
      onRefreshReviews();
      addToast('success', t('reviews.validation.archiveSuccess'));
    }).catch((err) => {
      console.error("Erro ao arquivar avaliação no Supabase:", err);
      addToast('error', `${t('reviews.validation.sendError')}: ${err.message || err}`);
    });
  };

  const currentEditValue =
    activeEditLang === 'en' ? replyEn : activeEditLang === 'es' ? replyEs : replyText;
  const currentEditSetter = (v: string) => {
    if (activeEditLang === 'en') setReplyEn(v);
    else if (activeEditLang === 'es') setReplyEs(v);
    else setReplyText(v);
  };
  const availableLangs: { code: 'pt' | 'en' | 'es'; label: string; flag: string; available: boolean }[] = [
    { code: 'pt', label: 'PT', flag: '🇵🇹', available: true },
    { code: 'en', label: 'EN', flag: '🇬🇧', available: Boolean(replyEn) },
    { code: 'es', label: 'ES', flag: '🇪🇸', available: Boolean(replyEs) },
  ];

  return (
    <div className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5 font-sans">
            <MessageSquare className="h-6 w-6 text-violet-400" />
            {t('reviews.title')}
          </h2>
          <p className="text-slate-400 text-sm mt-1">{t('reviews.subtitle')}</p>
        </div>

        {/* Resumo Rápido de Status */}
        <div className="flex bg-slate-900 border border-slate-800 p-1.5 rounded-xl text-xs gap-3">
          <div className="px-3 py-1 bg-violet-500/10 text-violet-400 rounded-lg border border-violet-500/10 font-semibold">
            {t('reviews.average')}
          </div>
          <div className="px-3 py-1 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/10 font-semibold flex items-center gap-1">
            {t('reviews.pending', { count: pendingReviews.length })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Coluna 1 & 2: Caixa de Entrada de Avaliações */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col space-y-4">
          <h3 className="text-base font-bold text-white border-b border-slate-800/60 pb-3">
            {t('reviews.queue')}
          </h3>

          <div className="flex-1 max-h-[500px] overflow-y-auto space-y-3 pr-1">
            {locationReviews.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title={t('reviews.emptyTitle')}
                description={t('reviews.emptyDesc')}
                variant="inline"
              />
            ) : (
              locationReviews.map((rev) => {
                const isSelected = rev.id === selectedReviewId;
                const statusKey = rev.status === 'replied' ? 'replied' : rev.status === 'ignored' ? 'ignored' : 'waiting';
                return (
                  <div
                    key={rev.id}
                    onClick={() => handleSelectReview(rev)}
                    className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected 
                        ? 'bg-violet-600/10 border-violet-500/30' 
                        : 'bg-slate-950/20 border-slate-900 hover:border-slate-850'
                    }`}
                  >
                    {/* Customer Avatar */}
                    <img 
                      src={rev.avatarUrl || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=120&q=80'} 
                      alt={rev.customerName}
                      className="h-10 w-10 rounded-full border border-slate-800 object-cover mt-0.5"
                    />

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-100">{rev.customerName}</h4>
                        
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500">{rev.date}</span>
                          <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${
                            rev.status === 'replied' 
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                              : rev.status === 'ignored'
                              ? 'bg-slate-900 text-slate-500 border-slate-800'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse'
                          }`}>
                            {t(`reviews.status.${statusKey}`)}
                          </span>
                        </div>
                      </div>

                      {/* Stars */}
                      <div className="flex text-xs">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <span key={s} className={s <= rev.rating ? 'text-amber-400' : 'text-slate-800'}>★</span>
                        ))}
                      </div>

                      {/* Comentário */}
                      <p className="text-xs text-slate-400 leading-normal">{rev.comment || <span className="text-slate-600 italic">{t('reviews.emptyReply')}</span>}</p>

                      {/* Resposta Atual se houver */}
                      {rev.status === 'replied' && rev.aiResponse && (
                        <div className="bg-slate-950/80 rounded-xl p-3 border border-slate-850 mt-2 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <UserCheck className="h-3 w-3 text-emerald-400" />
                            <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wide">{t('reviews.yourReply')}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 italic leading-relaxed">"{rev.aiResponse}"</p>
                          {(rev.aiResponseEn || rev.aiResponseEs) && (
                            <div className="flex gap-1.5 pt-1">
                              {rev.aiResponseEn && <span className="text-[9px] font-mono bg-slate-900 px-1.5 py-0.5 rounded text-slate-500">🇬🇧 EN</span>}
                              {rev.aiResponseEs && <span className="text-[9px] font-mono bg-slate-900 px-1.5 py-0.5 rounded text-slate-500">🇪🇸 ES</span>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Coluna 3: Central de Resposta Humana Inteligente */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between min-h-[480px]">
          {selectedReview ? (
            <div className="space-y-6 flex-1 flex flex-col">
              <h3 className="text-base font-bold text-white border-b border-slate-800/60 pb-3 flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-violet-400" />
                {t('reviews.autoReply')}
              </h3>

              {/* Detalhes do Cliente em Foco */}
              <div className="space-y-2.5 bg-slate-950/50 p-4 rounded-xl border border-slate-900">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{t('reviews.customer')}</span>
                  <span className="text-amber-400 font-bold text-xs">{t('reviews.rating', { rating: selectedReview.rating })}</span>
                </div>
                <p className="text-xs font-bold text-white leading-none">{selectedReview.customerName}</p>
                <p className="text-xs text-slate-400 italic line-clamp-3 leading-normal">
                  "{selectedReview.comment || t('reviews.emptyReply')}"
                </p>
              </div>

              {/* Opções de tradução multi-idioma */}
              {selectedReview.status !== 'replied' && (
                <div className="space-y-2 p-3 rounded-xl bg-slate-950/40 border border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <Languages className="h-3.5 w-3.5 text-cyan-400" />
                    <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">{t('reviews.translateTo')}</span>
                    <span className="text-[9px] text-slate-500 ml-auto">{t('reviews.creditCost')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800 hover:border-cyan-500/30 cursor-pointer transition-all">
                      <input
                        type="checkbox"
                        checked={translateEn}
                        onChange={(e) => setTranslateEn(e.target.checked)}
                        className="rounded text-cyan-600 focus:ring-cyan-500 bg-slate-950 border-slate-700 h-3.5 w-3.5"
                      />
                      <span className="text-base leading-none">🇬🇧</span>
                      <span className="text-xs font-bold text-slate-300">{t('reviews.translateEn')}</span>
                    </label>
                    <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800 hover:border-cyan-500/30 cursor-pointer transition-all">
                      <input
                        type="checkbox"
                        checked={translateEs}
                        onChange={(e) => setTranslateEs(e.target.checked)}
                        className="rounded text-cyan-600 focus:ring-cyan-500 bg-slate-950 border-slate-700 h-3.5 w-3.5"
                      />
                      <span className="text-base leading-none">🇪🇸</span>
                      <span className="text-xs font-bold text-slate-300">{t('reviews.translateEs')}</span>
                    </label>
                  </div>
                  {isTranslating && (
                    <div className="flex items-center gap-2 text-[10px] text-cyan-400">
                      <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      {t('reviews.translating')}
                    </div>
                  )}
                </div>
              )}

              {/* Botão para Acionar IA */}
              {selectedReview.status !== 'replied' && (
                <button
                  type="button"
                  onClick={handleGenerateReply}
                  disabled={isGenerating || isTranslating}
                  className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:bg-violet-600/50 text-white text-xs font-bold transition-all duration-300 hover:shadow-lg hover:shadow-violet-600/20 border border-violet-500 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      {t('reviews.generating')}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      {t('reviews.generateButton')}
                    </>
                  )}
                </button>
              )}

              {/* Editor da Resposta com tabs PT/EN/ES */}
              <div className="flex-1 flex flex-col space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">{t('reviews.messageLabel')}</label>
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                    {availableLangs.map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        disabled={!lang.available}
                        onClick={() => setActiveEditLang(lang.code)}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold transition-all ${
                          activeEditLang === lang.code
                            ? 'bg-violet-600 text-white shadow-inner'
                            : lang.available
                            ? 'text-slate-300 hover:text-white'
                            : 'text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <span>{lang.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={6}
                  value={currentEditValue}
                  onChange={(e) => currentEditSetter(e.target.value)}
                  disabled={selectedReview.status === 'replied'}
                  placeholder={t('reviews.messagePlaceholder')}
                  className="w-full flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-sans leading-relaxed resize-none"
                />
              </div>

              {/* Ações de envio */}
              {selectedReview.status !== 'replied' && (
                <div className="pt-4 border-t border-slate-850 mt-4 flex gap-3">
                  <button
                    onClick={() => handleIgnoreReview(selectedReview.id)}
                    className="py-3 px-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <EyeOff className="h-4 w-4" /> {t('reviews.archive')}
                  </button>
                  <button
                    onClick={handleSendReply}
                    className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 border border-violet-500 text-white text-xs font-bold hover:shadow-lg hover:shadow-violet-600/20 hover:scale-102 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" /> {t('reviews.send')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-2">
              <MessageSquare className="h-8 w-8 text-slate-700 animate-pulse" />
              <p className="text-xs text-slate-500 italic">{t('reviews.selectPrompt')}</p>
            </div>
          )}

          {/* Otimizado card info */}
          <div className="mt-4 border-t border-slate-850 pt-4 flex items-center justify-between text-[11px] text-slate-500">
            <span>{t('reviews.liveSync')}</span>
            <span className="flex items-center gap-1 font-bold text-emerald-500">
              <CheckCircle className="h-3 w-3" /> {t('reviews.connected')}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
