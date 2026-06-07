import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  FileText, 
  Sparkles, 
  Image as ImageIcon, 
  Calendar, 
  Globe, 
  Phone,
  Eye,
  CheckCircle,
  Clock,
  ExternalLink,
  Send,
  Languages
} from 'lucide-react';
import { generateAiPost, translatePost, TargetLanguage } from '../utils/mockData';
import { Post, Location, Profile } from '../utils/storage';
import { dbDeductCredit, dbAddPost } from '../utils/supabase';
import { trackEvent, captureError } from '../utils/monitoring';
import { useToast } from './Toast';
import EmptyState from './EmptyState';

interface PostGeneratorProps {
  activeLocation: Location | null;
  posts: Post[];
  profile: Profile;
  onNavigateToTab: (tab: string) => void;
  onRefreshPosts: () => void;
}

export default function PostGenerator({ activeLocation, posts, profile, onNavigateToTab, onRefreshPosts }: PostGeneratorProps) {
  const { t, i18n } = useTranslation();
  const { addToast } = useToast();
  // Estado do Form
  const [content, setContent] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [contentEs, setContentEs] = useState('');
  const [promptText, setPromptText] = useState('');
  const [keywordsInput, setKeywordsInput] = useState('');
  const [ctaType, setCtaType] = useState<'LEARN_MORE' | 'CALL' | 'BOOK' | 'NONE'>('LEARN_MORE');
  const [ctaUrl, setCtaUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [selectedMetadata, setSelectedMetadata] = useState<any>(null);
  
  // Tradução multi-idioma
  const [translateEn, setTranslateEn] = useState(false);
  const [translateEs, setTranslateEs] = useState(false);
  const [activeEditLang, setActiveEditLang] = useState<'pt' | 'en' | 'es'>('pt');
  
  // Agendamento
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');

  // Visualização de Preview
  const [previewTab, setPreviewTab] = useState<'search' | 'maps' | 'schedule' | 'review'>('search');

  // Imagens personalizadas otimizadas carregadas nesta sessão
  const [customImages, setCustomImages] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('conecta_rank_post_custom_images');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Salva imagens customizadas no localStorage sempre que houver alteração
  useEffect(() => {
    try {
      localStorage.setItem('conecta_rank_post_custom_images', JSON.stringify(customImages));
    } catch (e) {
      console.warn("Erro ao salvar imagens customizadas (quota excedida):", e);
      setCustomImages([]);
    }
  }, [customImages]);

  // Limpa dados corrompidos do localStorage ao montar
  useEffect(() => {
    try {
      const draftSize = (localStorage.getItem('conecta_rank_post_draft') || '').length;
      if (draftSize > 500000) {
        localStorage.removeItem('conecta_rank_post_draft');
      }
      const imgSize = (localStorage.getItem('conecta_rank_post_custom_images') || '').length;
      if (imgSize > 500000) {
        localStorage.removeItem('conecta_rank_post_custom_images');
      }
    } catch {}
  }, []);

  // Carrega rascunho de postagem do localStorage ao montar
  useEffect(() => {
    try {
      const saved = localStorage.getItem('conecta_rank_post_draft');
      if (saved) {
        const draft = JSON.parse(saved);
        if (draft.content) setContent(draft.content);
        if (draft.promptText) setPromptText(draft.promptText);
        if (draft.keywordsInput) setKeywordsInput(draft.keywordsInput);
        if (draft.ctaType) setCtaType(draft.ctaType);
        if (draft.ctaUrl) setCtaUrl(draft.ctaUrl);
        if (draft.imageUrl) setImageUrl(draft.imageUrl);
        if (draft.selectedMetadata) setSelectedMetadata(draft.selectedMetadata);
        if (draft.isScheduled !== undefined) setIsScheduled(draft.isScheduled);
        if (draft.scheduleDate) setScheduleDate(draft.scheduleDate);
        if (draft.scheduleTime) setScheduleTime(draft.scheduleTime);
      }
    } catch (e) {
      console.warn("Erro ao carregar rascunho de postagem:", e);
    }
  }, []);

  // Salva o rascunho automaticamente a cada alteração
  useEffect(() => {
    try {
      const draftSize = (localStorage.getItem('conecta_rank_post_draft') || '').length;
      if (draftSize > 500000) {
        localStorage.removeItem('conecta_rank_post_draft');
      }
      const imgSize = (localStorage.getItem('conecta_rank_post_custom_images') || '').length;
      if (imgSize > 500000) {
        localStorage.removeItem('conecta_rank_post_custom_images');
      }
    } catch {}
  }, []);

  // Carrega rascunho de postagem do localStorage ao montar
  useEffect(() => {
    try {
      const saved = localStorage.getItem('conecta_rank_post_draft');
      if (saved) {
        const draft = JSON.parse(saved);
        if (draft.content) setContent(draft.content);
        if (draft.promptText) setPromptText(draft.promptText);
        if (draft.keywordsInput) setKeywordsInput(draft.keywordsInput);
        if (draft.ctaType) setCtaType(draft.ctaType);
        if (draft.ctaUrl) setCtaUrl(draft.ctaUrl);
        if (draft.imageUrl) setImageUrl(draft.imageUrl);
        if (draft.selectedMetadata) setSelectedMetadata(draft.selectedMetadata);
        if (draft.isScheduled !== undefined) setIsScheduled(draft.isScheduled);
        if (draft.scheduleDate) setScheduleDate(draft.scheduleDate);
        if (draft.scheduleTime) setScheduleTime(draft.scheduleTime);
      }
    } catch (e) {
      console.warn("Erro ao carregar rascunho de postagem:", e);
    }
  }, []);

  // Salva o rascunho automaticamente a cada alteração
  useEffect(() => {
    try {
      if (
        content.trim() || 
        promptText.trim() || 
        keywordsInput.trim() || 
        ctaUrl.trim() || 
        isScheduled
      ) {
        const draft = {
          content,
          promptText,
          keywordsInput,
          ctaType,
          ctaUrl,
          selectedMetadata,
          isScheduled,
          scheduleDate,
          scheduleTime
        };
        localStorage.setItem('conecta_rank_post_draft', JSON.stringify(draft));
      } else {
        localStorage.removeItem('conecta_rank_post_draft');
      }
    } catch (e) {
      console.warn('Erro ao salvar rascunho (localStorage cheio?):', e);
    }
  }, [content, promptText, keywordsInput, ctaType, ctaUrl, selectedMetadata, isScheduled, scheduleDate, scheduleTime]);

  // Função auxiliar para limpar rascunho e resetar campos
  const clearPostDraft = () => {
    localStorage.removeItem('conecta_rank_post_draft');
    setContent('');
    setContentEn('');
    setContentEs('');
    setActiveEditLang('pt');
    setPromptText('');
    setKeywordsInput('');
    setCtaType('LEARN_MORE');
    setCtaUrl('');
    setIsScheduled(false);
    setScheduleDate('');
    setScheduleTime('');
    setTranslateEn(false);
    setTranslateEs(false);
    
    // Tenta resetar para a primeira imagem disponível
    if (optimizedImages.length > 0) {
      const firstImg = optimizedImages.find(img => img.id === 'opt_img_1') || optimizedImages[0];
      if (firstImg) {
        setImageUrl(firstImg.url);
        setSelectedMetadata(firstImg.metadata);
      }
    }
  };

  // Handler para ler imagem JPG otimizada local
  const handleCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    
    if (!file.type.match('image/jpeg') && !file.type.match('image/jpg')) {
      addToast('warning', t('generator.toast.invalidJpeg'));
      return;
    }

    if (!activeLocation) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64 = reader.result as string;
      const newImg = {
        id: 'cust_img_' + Math.random().toString(36).substring(2, 9),
        name: file.name.substring(0, 15) + '...',
        url: base64,
        metadata: {
          latitude: activeLocation.latitude,
          longitude: activeLocation.longitude,
          artist: profile.fullName,
          rating: 5,
          city: activeLocation.city,
          country: activeLocation.country === 'Portugal' ? 'PRT' : 'BRA',
          keywords: ['custom GMB post', activeLocation.name.toLowerCase()]
        },
        isReal: true
      };

      setCustomImages(prev => [newImg, ...prev]);
      setImageUrl(base64);
      setSelectedMetadata(newImg.metadata);
    };
  };

  // Busca postagens da localidade ativa que têm imagem e metadados reais
  const optimizedPosts = useMemo(() => {
    if (!activeLocation) return [];
    return posts.filter(
      (p) => p.locationId === activeLocation.id && p.imageUrl && p.metadataJson
    );
  }, [activeLocation, posts]);

  // Combina as postagens reais otimizadas com imagens de campanha pré-otimizadas (garantindo proporção 4:3 e selo 🌐)
  const optimizedImages = useMemo(() => {
    if (!activeLocation) return [];
    return [
      ...customImages,
      ...optimizedPosts.map(p => ({
        id: p.id,
        name: p.content.substring(0, 25) + '...',
        url: p.imageUrl!,
        metadata: p.metadataJson ? JSON.parse(p.metadataJson) : null,
        isReal: true
      })),
      {
        id: 'opt_img_1',
        name: 'Bacalhau à Brás (Otimizado)',
        url: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=400&q=80',
        metadata: {
          latitude: activeLocation.latitude,
          longitude: activeLocation.longitude,
          artist: profile.fullName,
          rating: 5,
          city: activeLocation.city,
          country: activeLocation.country === 'Portugal' ? 'PRT' : 'BRA',
          keywords: ['gastronomia local', 'melhor prato', activeLocation.name.toLowerCase()]
        },
        isReal: false
      },
      {
        id: 'opt_img_2',
        name: 'Grelhada Mista (Otimizado)',
        url: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80',
        metadata: {
          latitude: activeLocation.latitude,
          longitude: activeLocation.longitude,
          artist: profile.fullName,
          rating: 5,
          city: activeLocation.city,
          country: activeLocation.country === 'Portugal' ? 'PRT' : 'BRA',
          keywords: ['churrasco', 'grelhados', activeLocation.name.toLowerCase()]
        },
        isReal: false
      },
      {
        id: 'opt_img_3',
        name: 'Sobremesa Otimizada',
        url: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=400&q=80',
        metadata: {
          latitude: activeLocation.latitude,
          longitude: activeLocation.longitude,
          artist: profile.fullName,
          rating: 5,
          city: activeLocation.city,
          country: activeLocation.country === 'Portugal' ? 'PRT' : 'BRA',
          keywords: ['sobremesa gourmet', 'doce regional']
        },
        isReal: false
      },
      {
        id: 'opt_img_4',
        name: 'Fachada Otimizada',
        url: 'https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=400&q=80',
        metadata: {
          latitude: activeLocation.latitude,
          longitude: activeLocation.longitude,
          artist: profile.fullName,
          rating: 5,
          city: activeLocation.city,
          country: activeLocation.country === 'Portugal' ? 'PRT' : 'BRA',
          keywords: ['fachada', 'estabelecimento', 'visita']
        },
        isReal: false
      }
    ];
  }, [activeLocation, customImages, optimizedPosts]);

  // Auto-seleciona a primeira imagem da galeria ao trocar de localidade
  useEffect(() => {
    if (!activeLocation || optimizedImages.length === 0) return;
    setImageUrl(optimizedImages[0].url);
    setSelectedMetadata(optimizedImages[0].metadata);
  }, [activeLocation?.id, optimizedImages]);

  if (!activeLocation) {
    return (
      <div className="flex-1 p-8 flex flex-col items-center justify-center text-center">
        <h2 className="text-xl font-bold text-white mb-2">{t('generator.noLocation')}</h2>
        <p className="text-slate-400 max-w-sm">{t('generator.noLocationDesc')}</p>
      </div>
    );
  }

  // Gera postagem com IA (OpenAI / Local Simulation)
  const handleGeneratePost = async () => {
    // 💡 Gestão de Créditos: Bloqueio e Redirecionamento se créditos esgotados
    if (!profile.isPro && profile.credits <= 0) {
      addToast('error', t('generator.validation.noCredits'));
      onNavigateToTab('scanner'); // Direciona para o scanner/billing
      return;
    }

    if (!promptText.trim()) {
      addToast('warning', t('generator.validation.emptyPrompt'));
      return;
    }

    if (!activeLocation) {
      addToast('warning', t('generator.validation.noLocation'));
      setIsGenerating(false);
      return;
    }

    setIsGenerating(true);
    try {
      const keywords = keywordsInput
        ? keywordsInput.split(',').map(k => k.trim())
        : ['excelência', 'atendimento', activeLocation.city];

      const text = await generateAiPost(
        promptText.trim(),
        keywords,
        activeLocation.name,
        activeLocation.city,
        activeLocation.address
      );
      setContent(text);
      setContentEn('');
      setContentEs('');

      // Auto-seleciona a primeira imagem se não tiver nenhuma
      if (!imageUrl && optimizedImages.length > 0) {
        setImageUrl(optimizedImages[0].url);
        setSelectedMetadata(optimizedImages[0].metadata);
      }

      trackEvent('post_generated', {
        locationId: activeLocation.id,
        hasImage: Boolean(imageUrl),
        isPro: profile.isPro,
        translateEn,
        translateEs
      });

      // 💡 Subtrai 1 crédito da conta e sincroniza com o banco Supabase
      await dbDeductCredit(profile);
      onRefreshPosts(); // atualiza os estados reativos
    } catch (err) {
      console.error(err);
      captureError(err, { context: 'post_generation' });
      addToast('error', t('generator.validation.generationError'));
    } finally {
      setIsGenerating(false);
    }

    // Traduções multi-idioma (após PT estar gerado)
    if (translateEn || translateEs) {
      setIsTranslating(true);
      const targets: { code: TargetLanguage; set: (v: string) => void }[] = [];
      if (translateEn) targets.push({ code: 'en', set: setContentEn });
      if (translateEs) targets.push({ code: 'es', set: setContentEs });

      for (const target of targets) {
        try {
          const translated = await translatePost(content, target.code);
          target.set(translated);
          trackEvent('post_translated', {
            locationId: activeLocation.id,
            targetLang: target.code
          });
        } catch (err) {
          console.error(`[Translation ${target.code}] Erro:`, err);
          captureError(err, { context: 'post_translation', targetLang: target.code });
        }
      }
      setIsTranslating(false);
    }
  };

  // Cria / Agenda a postagem
  const handleCreatePost = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeLocation) {
      addToast('warning', t('generator.validation.noLocation'));
      return;
    }
    if (!content.trim()) {
      addToast('warning', t('generator.validation.emptyContent'));
      return;
    }

    const newPost: Post = {
      id: 'pst_' + Math.random().toString(36).substring(2, 9),
      userId: profile.id || 'usr_1',
      locationId: activeLocation.id,
      content: content.trim(),
      contentEn: contentEn.trim() || undefined,
      contentEs: contentEs.trim() || undefined,
      imageUrl: imageUrl || undefined,
      status: isScheduled ? 'scheduled' : 'published',
      scheduledAt: isScheduled ? `${scheduleDate}T${scheduleTime}` : undefined,
      ctaType,
      ctaUrl: ctaType !== 'NONE' ? ctaUrl || activeLocation.website : undefined,
      metadataJson: selectedMetadata ? JSON.stringify(selectedMetadata) : undefined
    };

    dbAddPost(newPost).then(() => {
      const langCount = 1 + (newPost.contentEn ? 1 : 0) + (newPost.contentEs ? 1 : 0);
      trackEvent('post_created', {
        locationId: activeLocation.id,
        status: newPost.status,
        hasMetadata: Boolean(newPost.metadataJson),
        languageCount: langCount
      });
      onRefreshPosts();

      // Limpa Form e Rascunho
      clearPostDraft();

      if (langCount > 1) {
        addToast('success', t('generator.validation.savedWithTranslations', { count: langCount }));
      } else if (isScheduled) {
        addToast('success', t('generator.validation.savedScheduled'));
      } else {
        addToast('success', t('generator.validation.savedPublished'));
      }
    }).catch((err) => {
      console.error("Erro ao criar postagem no Supabase:", err);
      captureError(err, { context: 'post_create' });
      addToast('error', `${t('generator.validation.saveError')}: ${err.message || err}`);
    });
  };

  // Label amigável de CTAs
  const getCtaLabel = (type: string) => {
    switch (type) {
      case 'LEARN_MORE': return t('generator.ctaLearnMore');
      case 'CALL': return t('generator.ctaCall');
      case 'BOOK': return t('generator.ctaBook');
      default: return '';
    }
  };

  if (!activeLocation) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="glass-panel rounded-2xl border border-slate-800 p-10 max-w-md text-center space-y-4">
          <FileText className="h-12 w-12 text-slate-500 mx-auto" />
          <h3 className="text-lg font-bold text-slate-300">{t('generator.noLocation')}</h3>
          <p className="text-sm text-slate-500 leading-relaxed">
            {t('generator.selectLocationDesc').split('Definições')[0]}
            <span className="text-violet-400 font-bold cursor-pointer" onClick={() => onNavigateToTab('settings')}>
              {i18n.language.startsWith('pt') ? 'Definições' : i18n.language.startsWith('es') ? 'Ajustes' : 'Settings'}
            </span>
            {t('generator.selectLocationDesc').split('Definições')[1] || ''}
          </p>
        </div>
      </div>
    );
  }

  const currentEditValue =
    activeEditLang === 'en' ? contentEn : activeEditLang === 'es' ? contentEs : content;
  const currentEditSetter = (v: string) => {
    if (activeEditLang === 'en') setContentEn(v);
    else if (activeEditLang === 'es') setContentEs(v);
    else setContent(v);
  };
  const availableLangs: { code: 'pt' | 'en' | 'es'; label: string; flag: string; available: boolean }[] = [
    { code: 'pt', label: 'PT', flag: '🇵🇹', available: true },
    { code: 'en', label: 'EN', flag: '🇬🇧', available: Boolean(contentEn) },
    { code: 'es', label: 'ES', flag: '🇪🇸', available: Boolean(contentEs) },
  ];

  return (
    <div className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5 font-sans">
            <FileText className="h-6 w-6 text-violet-400" />
            {t('generator.title')}
          </h2>
          <p className="text-slate-400 text-sm mt-1">{t('generator.subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Coluna 1: Criador de Conteúdo */}
        <form onSubmit={handleCreatePost} className="glass-panel p-6 rounded-2xl flex flex-col space-y-6">
          <h3 className="text-base font-bold text-white border-b border-slate-800/60 pb-3 flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-violet-400" />
            {t('generator.creator')}
          </h3>

          {/* Prompt de IA */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('generator.promptLabel')}</label>
            <textarea
              rows={2}
              placeholder={t('generator.promptPlaceholder')}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
            />
          </div>

          {/* Palavras-chave SEO */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('generator.keywordsLabel')}</label>
            <input
              type="text"
              placeholder={t('generator.keywordsPlaceholder')}
              value={keywordsInput}
              onChange={(e) => setKeywordsInput(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
            />
          </div>

          {/* Opções de tradução multi-idioma */}
          <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-950/40 border border-slate-800/80">
            <div className="flex items-center gap-2">
              <Languages className="h-3.5 w-3.5 text-cyan-400" />
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">{t('generator.translateTo')}</span>
              <span className="text-[9px] text-slate-500 ml-auto">{t('generator.creditHint')}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900/60 border border-slate-800 hover:border-cyan-500/30 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={translateEn}
                  onChange={(e) => setTranslateEn(e.target.checked)}
                  className="rounded text-cyan-600 focus:ring-cyan-500 bg-slate-950 border-slate-700 h-3.5 w-3.5"
                />
                <span className="text-base leading-none">🇬🇧</span>
                <span className="text-xs font-bold text-slate-300">{t('generator.translateEn')}</span>
              </label>
              <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900/60 border border-slate-800 hover:border-cyan-500/30 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  checked={translateEs}
                  onChange={(e) => setTranslateEs(e.target.checked)}
                  className="rounded text-cyan-600 focus:ring-cyan-500 bg-slate-950 border-slate-700 h-3.5 w-3.5"
                />
                <span className="text-base leading-none">🇪🇸</span>
                <span className="text-xs font-bold text-slate-300">{t('generator.translateEs')}</span>
              </label>
            </div>
            {isTranslating && (
              <div className="flex items-center gap-2 text-[10px] text-cyan-400 pt-1">
                <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {t('generator.translating', { lang: translateEn && translateEs ? 'EN/ES' : translateEn ? 'EN' : 'ES' })}
              </div>
            )}
          </div>

          {/* Ação de gerar */}
          <button
            type="button"
            onClick={handleGeneratePost}
            disabled={isGenerating || isTranslating}
            className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:bg-violet-600/50 text-white text-xs font-bold transition-all duration-300 hover:shadow-lg hover:shadow-violet-600/20 border border-violet-500 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {t('generator.generating')}
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {t('generator.generateButton')}
              </>
            )}
          </button>

          {/* Editor de Texto Final com seletor de idioma */}
          <div className="space-y-2">
            <div className="flex justify-between items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                {availableLangs.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    disabled={!lang.available}
                    onClick={() => setActiveEditLang(lang.code)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
                      activeEditLang === lang.code
                        ? 'bg-violet-600 text-white shadow-inner'
                        : lang.available
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-600 cursor-not-allowed'
                    }`}
                    title={lang.available ? lang.label : `${lang.label} (${t('generator.langNotGenerated')})`}
                  >
                    <span className="text-xs leading-none">{lang.flag}</span>
                    <span>{lang.label}</span>
                  </button>
                ))}
              </div>
              <span className={`text-[10px] font-bold ${currentEditValue.length >= 1300 && currentEditValue.length <= 1500 ? 'text-emerald-400' : 'text-slate-500'}`}>
                {currentEditValue.length} / 1500
              </span>
            </div>
            <textarea
              rows={7}
              placeholder={t('generator.postTextPlaceholder')}
              value={currentEditValue}
              onChange={(e) => currentEditSetter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-sans"
            />
          </div>

          {/* Selecionar Imagem da Campanha */}
          <div className="space-y-3">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('generator.imagePicker')}</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Card de Upload de Imagem Personalizada */}
              <label className="relative rounded-xl overflow-hidden border-2 border-dashed border-slate-800 hover:border-violet-500/50 bg-slate-950/20 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 aspect-[4/3] group">
                <ImageIcon className="h-6 w-6 text-slate-500 group-hover:text-violet-400 group-hover:scale-110 transition-all duration-300" />
                <span className="text-[9px] font-bold text-slate-400 mt-1.5 group-hover:text-violet-400">{t('generator.uploadOwn')}</span>
                <span className="text-[8px] text-slate-600">{t('generator.uploadFormat')}</span>
                <input 
                  type="file" 
                  accept=".jpg,.jpeg" 
                  onChange={handleCustomImageUpload} 
                  className="hidden" 
                />
              </label>

              {optimizedImages.map((img) => {
                const isSelected = imageUrl === img.url;
                return (
                  <div
                    key={img.id}
                    onClick={() => {
                      setImageUrl(img.url);
                      setSelectedMetadata(img.metadata);
                    }}
                    className={`relative rounded-xl overflow-hidden border-2 cursor-pointer transition-all aspect-[4/3] ${
                      isSelected ? 'border-violet-500 scale-98 shadow-md' : 'border-slate-800 opacity-60 hover:opacity-90 hover:scale-102'
                    }`}
                  >
                    <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                    
                    {/* Selo Verde Globo 🌐 */}
                    <span className="absolute top-2 right-2 bg-emerald-500/90 text-white rounded-full p-1 shadow backdrop-blur-sm" title={t('generator.mockup.imageOptimizedTitle')}>
                      <Globe className="h-3.5 w-3.5 text-white" />
                    </span>

                    <span className="absolute bottom-0 inset-x-0 bg-slate-950/80 text-[8px] font-bold text-white text-center py-1 truncate px-1">
                      {img.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Configuração de CTA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('generator.ctaLabel')}</label>
              <select
                value={ctaType}
                onChange={(e: any) => setCtaType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="LEARN_MORE">{t('generator.ctaLearnMore')}</option>
                <option value="CALL">{t('generator.ctaCall')}</option>
                <option value="BOOK">{t('generator.ctaBook')}</option>
                <option value="NONE">{t('generator.ctaNone')}</option>
              </select>
            </div>
            
            {ctaType !== 'NONE' && ctaType !== 'CALL' && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('generator.ctaUrlLabel')}</label>
                <input
                  type="url"
                  placeholder={t('generator.ctaUrlPlaceholder')}
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                />
              </div>
            )}
          </div>

          {/* Agendamento Toggle e Campos */}
          <div className="space-y-4 pt-3 border-t border-slate-800/60">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isScheduled}
                onChange={(e) => setIsScheduled(e.target.checked)}
                className="rounded text-violet-600 focus:ring-violet-500 bg-slate-950 border-slate-800 h-4.5 w-4.5"
              />
              <span className="text-xs font-bold text-slate-300">{t('generator.scheduleLabel')}</span>
            </label>

            {isScheduled && (
              <div className="space-y-3 animate-fadeIn">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('generator.scheduleDate')}</label>
                    <input
                      type="date"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('generator.scheduleTime')}</label>
                    <input
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                    />
                  </div>
                </div>
                {scheduleDate && scheduleTime && (() => {
                  const scheduledDate = new Date(`${scheduleDate}T${scheduleTime}`);
                  const isPast = scheduledDate.getTime() <= Date.now();
                  const formatted = scheduledDate.toLocaleString(
                    i18n.language.startsWith('pt') ? 'pt-PT' : i18n.language.startsWith('es') ? 'es-ES' : 'en-GB',
                    {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }
                  );
                  return (
                    <div className={`p-3 rounded-xl border text-[11px] flex items-start gap-2 ${
                      isPast
                        ? 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                        : 'bg-cyan-500/10 border-cyan-500/25 text-cyan-300'
                    }`}>
                      <Clock className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                      <div className="leading-relaxed">
                        {isPast
                          ? t('generator.scheduleHintPast', { date: formatted })
                          : t('generator.scheduleHintFuture', { date: formatted })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Ações de envio */}
          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={content.length > 1500 || !content.trim()}
              className="py-3.5 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 border border-violet-500 text-white font-bold text-xs hover:shadow-lg hover:shadow-violet-600/20 hover:scale-102 transition-all cursor-pointer disabled:bg-violet-600/40 disabled:border-violet-500/20 disabled:cursor-not-allowed"
            >
              {isScheduled ? t('generator.schedulePublish') : t('generator.publishNow')}
            </button>
          </div>
        </form>

        {/* Coluna 2: Previews Realistas */}
        <div className="flex flex-col space-y-6">
          {/* Navegação de Abas do Preview */}
          <div className="flex bg-slate-900 border border-slate-800/80 p-1 rounded-xl text-xs font-bold shadow-md">
            <button
              onClick={() => setPreviewTab('search')}
              className={`flex-1 flex items-center justify-center py-2.5 rounded-lg transition-all gap-1.5 ${
                previewTab === 'search' ? 'bg-violet-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="h-4 w-4" /> {t('generator.previewSearch')}
            </button>
            <button
              onClick={() => setPreviewTab('maps')}
              className={`flex-1 flex items-center justify-center py-2.5 rounded-lg transition-all gap-1.5 ${
                previewTab === 'maps' ? 'bg-violet-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Globe className="h-4 w-4" /> {t('generator.previewMaps')}
            </button>
            <button
              onClick={() => setPreviewTab('schedule')}
              className={`flex-1 flex items-center justify-center py-2.5 rounded-lg transition-all gap-1.5 ${
                previewTab === 'schedule' ? 'bg-violet-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="h-4 w-4" /> {t('generator.previewSchedule')}
            </button>
            <button
              onClick={() => setPreviewTab('review')}
              className={`flex-1 flex items-center justify-center py-2.5 rounded-lg transition-all gap-1.5 ${
                previewTab === 'review' ? 'bg-violet-600 text-white shadow-inner' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="h-4 w-4" /> {t('generator.previewReview')}
            </button>
          </div>

          {/* Conteúdo do Preview */}
          <div className="flex-1 glass-panel p-6 rounded-2xl flex flex-col justify-between min-h-[480px]">
            {previewTab === 'search' ? (
              /* MOCKUP GOOGLE SEARCH DESKTOP */
              <div className="space-y-6 flex-1">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 border-b border-slate-850 pb-2 mb-4">{t('generator.mockup.searchHeader')}</h4>
                  
                  {/* Google Search Card container */}
                  <div className="bg-slate-950 border border-slate-850 rounded-xl p-5 shadow-lg space-y-4 max-w-sm mx-auto">
                    {/* Header: Logo, Nome, Estrelas */}
                    <div className="flex items-start justify-between border-b border-slate-850 pb-3">
                      <div className="space-y-1">
                        <h5 className="font-extrabold text-sm text-sky-400 hover:underline cursor-pointer">{activeLocation.name}</h5>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-amber-400 font-bold">4.8</span>
                          <span className="text-xs text-amber-400">★★★★★</span>
                          <span className="text-[10px] text-slate-500">{t('generator.mockup.rating', { count: 152 })}</span>
                        </div>
                      </div>
                      <div className="h-8 w-8 rounded-full bg-violet-600 flex items-center justify-center font-bold text-xs text-white">
                        {activeLocation.name.charAt(0)}
                      </div>
                    </div>

                    {/* Endereço e Dados rápidos */}
                    <div className="text-[11px] text-slate-400 space-y-1">
                      <p>📍 {activeLocation.address || t('generator.mockup.noAddress')}</p>
                      <p>📞 {activeLocation.phone || t('generator.mockup.noPhone')}</p>
                      <p>🌐 {activeLocation.website || t('generator.mockup.noWebsite')}</p>
                    </div>

                    {/* Post local do GBP */}
                    <div className="border border-slate-800 rounded-lg p-3 bg-slate-900/60 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-5 w-5 rounded-full bg-violet-600 flex items-center justify-center font-bold text-[9px] text-white">
                          {activeLocation.name.charAt(0)}
                        </div>
                        <span className="text-[10px] font-bold text-white">{t('generator.mockup.publishedBy', { name: activeLocation.name })}</span>
                      </div>

                      {imageUrl && (
                        <img src={imageUrl} alt="Post preview" className="w-full h-32 object-cover rounded-md border border-slate-800" />
                      )}

                      <p className="text-[11px] text-slate-300 leading-normal line-clamp-3">
                        {currentEditValue || '...'}
                      </p>

                      {ctaType !== 'NONE' && (
                        <button type="button" className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded text-[10px] font-bold flex items-center gap-1.5 shadow">
                          {ctaType === 'CALL' ? <Phone className="h-3 w-3" /> : <ExternalLink className="h-3 w-3" />}
                          {getCtaLabel(ctaType)}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : previewTab === 'maps' ? (
              /* MOCKUP GOOGLE MAPS MOBILE */
              <div className="space-y-6 flex-1">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 border-b border-slate-850 pb-2 mb-4">{t('generator.mockup.mapsHeader')}</h4>
                  
                  {/* Phone screen shape */}
                  <div className="border-4 border-slate-800 bg-slate-950 rounded-[28px] p-4 max-w-[270px] mx-auto shadow-2xl relative min-h-[400px]">
                    {/* Speaker notch */}
                    <div className="absolute top-2 left-1/2 transform -translate-x-1/2 h-4 w-16 bg-slate-800 rounded-full z-20" />
                    
                    <div className="pt-4 space-y-3">
                      {/* Search Bar Fictícia */}
                      <div className="bg-slate-900 border border-slate-850 rounded-xl p-2 flex items-center text-[10px] text-slate-500 shadow-inner">
                        🔍 {activeLocation.name}
                      </div>

                      {/* Map Image Simulator */}
                      <div className="h-24 bg-slate-900 rounded-xl border border-slate-850 relative overflow-hidden flex items-center justify-center">
                        <span className="text-[10px] text-slate-600 font-bold uppercase tracking-wider">{t('generator.mockup.mapActive')}</span>
                        <div className="absolute h-4 w-4 bg-violet-500 rounded-full animate-ping opacity-60" />
                        <div className="absolute h-2.5 w-2.5 bg-violet-600 rounded-full border-2 border-white" />
                      </div>

                      {/* Card da Empresa */}
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
                        <h5 className="font-extrabold text-[11px] text-white leading-tight">{activeLocation.name}</h5>
                        <p className="text-[9px] text-amber-400">★★★★★ <span className="text-slate-500 font-medium">(152)</span></p>
                        
                        {/* Novidades tab GBP Mobile */}
                        <div className="border-t border-slate-800 pt-2.5 space-y-2">
                          <span className="text-[9px] font-bold text-violet-400 uppercase tracking-wide">{t('generator.mockup.news')}</span>
                          
                          {imageUrl && (
                            <img src={imageUrl} alt="Mobile preview" className="w-full h-20 object-cover rounded border border-slate-800" />
                          )}
                          
                          <p className="text-[9px] text-slate-300 leading-normal line-clamp-3">
                            {currentEditValue || '...'}
                          </p>

                          {ctaType !== 'NONE' && (
                            <button type="button" className="w-full py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded text-[9px] font-bold flex items-center justify-center gap-1 shadow">
                              {getCtaLabel(ctaType)}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : previewTab === 'schedule' ? (
              /* CALENDÁRIO EDITORIAL */
              <div className="space-y-4 flex-1">
                <h4 className="text-xs font-bold text-slate-400 border-b border-slate-850 pb-2 mb-4">{t('generator.mockup.scheduleHeader')}</h4>

                {(() => {
                  const recentPublished = posts
                    .filter((p) => p.status === 'published' && p.publishedAt)
                    .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))
                    .slice(0, 3);
                  if (recentPublished.length > 0) {
                    return (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 space-y-1.5">
                        <div className="flex items-center gap-1.5 font-bold">
                          <CheckCircle className="h-3.5 w-3.5" />
                          {t('generator.lastAuto')}
                        </div>
                        {recentPublished.map((p) => (
                          <div key={p.id} className="text-emerald-200/80 leading-relaxed pl-5">
                            • {new Date(p.publishedAt!).toLocaleString(
                              i18n.language.startsWith('pt') ? 'pt-PT' : i18n.language.startsWith('es') ? 'es-ES' : 'en-GB',
                              { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }
                            )}
                            <span className="text-slate-400"> — {p.content.substring(0, 60)}{p.content.length > 60 ? '…' : ''}</span>
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return null;
                })()}

                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {posts.filter(p => p.status === 'scheduled').length === 0 ? (
                    <EmptyState
                      icon={Clock}
                      title={t('generator.noScheduled')}
                      description={t('generator.noScheduledDesc')}
                      variant="inline"
                    />
                  ) : (
                    posts.filter(p => p.status === 'scheduled').map((post) => (
                      <div key={post.id} className="bg-slate-900/60 border border-slate-850 rounded-xl p-4 flex gap-4">
                        {post.imageUrl && (
                          <img src={post.imageUrl} alt="Scheduled post thumbnail" className="h-12 w-12 rounded-lg object-cover border border-slate-800" />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-xs text-slate-300 truncate leading-tight">{post.content}</p>
                          <div className="flex items-center gap-3 text-[10px] text-slate-500 font-medium">
                            <span className="text-violet-400 font-bold bg-violet-500/10 px-1.5 py-0.5 rounded border border-violet-500/10">
                              {t('generator.mockup.scheduled')}
                            </span>
                            <span className="flex items-center gap-1">
                              📅 {post.scheduledAt ? new Date(post.scheduledAt).toLocaleDateString(i18n.language) : t('generator.mockup.toSchedule')}
                            </span>
                            <span className="flex items-center gap-1">
                              ⏰ {post.scheduledAt ? new Date(post.scheduledAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : t('generator.mockup.toSchedule')}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              /* REVISÃO FINAL */
                <div className="space-y-6 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h4 className="text-xs font-bold text-slate-400">{t('generator.previewReview')}</h4>
                    <div className="flex items-center gap-1.5">
                      {(contentEn || contentEs) && (
                        <div className="flex bg-slate-900 border border-slate-800 rounded-md p-0.5">
                          <button
                            type="button"
                            onClick={() => setActiveEditLang('pt')}
                            className={`px-1.5 py-0.5 text-[9px] font-bold rounded ${activeEditLang === 'pt' ? 'bg-violet-600 text-white' : 'text-slate-400'}`}
                          >PT</button>
                          {contentEn && (
                            <button
                              type="button"
                              onClick={() => setActiveEditLang('en')}
                              className={`px-1.5 py-0.5 text-[9px] font-bold rounded ${activeEditLang === 'en' ? 'bg-violet-600 text-white' : 'text-slate-400'}`}
                            >EN</button>
                          )}
                          {contentEs && (
                            <button
                              type="button"
                              onClick={() => setActiveEditLang('es')}
                              className={`px-1.5 py-0.5 text-[9px] font-bold rounded ${activeEditLang === 'es' ? 'bg-violet-600 text-white' : 'text-slate-400'}`}
                            >ES</button>
                          )}
                        </div>
                      )}
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        <Globe className="h-3.5 w-3.5 text-emerald-400" /> {t('generator.mockup.ready')}
                      </span>
                    </div>
                  </div>

                  {/* Detalhes do Local */}
                  <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-850/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('generator.mockup.destinationLocation')}</p>
                    <p className="text-xs font-bold text-white">🏢 {activeLocation.name}</p>
                    <p className="text-[10px] text-slate-400">📍 {activeLocation.address}</p>
                  </div>

                  {/* Texto do Post com Validador de Caracteres */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{t('generator.postTextLabel')}:</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        currentEditValue.length >= 1300 && currentEditValue.length <= 1500 
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/10' 
                          : 'bg-amber-500/15 text-amber-400 border border-amber-500/10'
                      }`}>
                        {currentEditValue.length} {currentEditValue.length >= 1300 && currentEditValue.length <= 1500 ? t('generator.mockup.idealOk') : t('generator.mockup.charRange')}
                      </span>
                    </div>
                    <div className="bg-slate-950 border border-slate-850 rounded-xl p-3.5 max-h-40 overflow-y-auto text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {currentEditValue || <span className="text-slate-600 italic">...</span>}
                    </div>
                  </div>

                  {/* Imagem Otimizada Selecionada */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">{t('generator.imagePicker')}:</span>
                    {imageUrl ? (
                      <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner group">
                        <img src={imageUrl} alt="Selected post" className="w-full h-full object-cover" />
                        
                        {/* Selo de Otimização no Preview */}
                        <div className="absolute top-3 left-3 bg-emerald-500/90 text-white rounded-full px-2.5 py-1 text-[9px] font-extrabold flex items-center gap-1.5 shadow backdrop-blur-sm">
                          <Globe className="h-3.5 w-3.5 text-white animate-pulse" />
                          <span>{t('generator.mockup.geoOptimized100')}</span>
                        </div>

                        {selectedMetadata && (
                          <div className="absolute bottom-0 inset-x-0 bg-slate-950/90 p-2.5 text-[9px] text-slate-400 border-t border-slate-850 grid grid-cols-2 gap-x-4 gap-y-1 font-mono">
                            <p className="truncate">📍 Lat: {Number(selectedMetadata.latitude).toFixed(6)}</p>
                            <p className="truncate">📍 Long: {Number(selectedMetadata.longitude).toFixed(6)}</p>
                            <p className="truncate">👤 {t('generator.mockup.artistLabel')} {selectedMetadata.artist || 'Conecta Rank'}</p>
                            <p className="truncate">⭐ {t('generator.mockup.ratingLabel')} {selectedMetadata.rating || 5} {t('generator.mockup.starsLabel')}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="h-28 flex items-center justify-center border border-dashed border-slate-850 rounded-xl">
                        <p className="text-xs text-slate-500 italic">—</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Botões de Ação na Revisão Final */}
                <div className="pt-4 border-t border-slate-850 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                    <span>{(contentEn || contentEs) ? `${t('generator.mockup.languagesLabel')} PT${contentEn ? '+EN' : ''}${contentEs ? '+ES' : ''}` : 'PT'}</span>
                    <span>CTA: {ctaType !== 'NONE' ? getCtaLabel(ctaType) : '—'}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCreatePost()}
                    disabled={!content.trim() || content.length > 1500}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 border border-violet-500 text-white text-xs font-bold hover:shadow-lg hover:shadow-violet-600/30 hover:scale-102 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:bg-violet-600/40 disabled:border-violet-500/20 disabled:cursor-not-allowed"
                  >
                    {isScheduled ? (
                      <>
                        <Clock className="h-4.5 w-4.5" />
                        {t('generator.schedulePublish')}
                      </>
                    ) : (
                      <>
                        <Send className="h-4.5 w-4.5" />
                        {t('generator.publishNow')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
            
            {/* Otimizado card info */}
            <div className="mt-6 border-t border-slate-850 pt-4 flex items-center justify-between text-xs text-slate-500">
              <span>{t('generator.readyToPublish')}</span>
              <span className="flex items-center gap-1 font-bold text-emerald-500">
                <CheckCircle className="h-3.5 w-3.5" /> {t('generator.optimized100')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
