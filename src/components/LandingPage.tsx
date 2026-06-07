import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Zap, Check, MapPin, Sparkles, ArrowRight, MessageSquare,
  ShieldCheck, Star, Radar, FileText, ChevronDown, ChevronRight,
  TrendingUp, Award, Image as ImageIcon, CheckCircle2, Phone, Play,
  Mail, X, Navigation,
  type LucideIcon
} from 'lucide-react';
import { reinitPosthogIfConsented } from '../utils/monitoring';
import { useScrollReveal } from '../hooks/useScrollReveal';
import LanguageSelector from './LanguageSelector';

interface LandingPageProps {
  onStart: () => void;
  onNavigateLegal: (page: 'privacy' | 'terms') => void;
}

interface CookieConsent {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
}

interface Niche {
  id: string;
  name: string;
  keywords: string[];
  titleBefore: string;
  descBefore: string;
  titleAfter: string;
  keywordsInjected: string[];
  copytext: string;
}

interface City {
  id: string;
  name: string;
  lat: string;
  lng: string;
  suffix: string;
}

const trustLogos = [
  'Braga Digital', 'Lisboa Studio', 'Porto Marketing',
  'Algarve Web', 'Coimbra SEO', 'Aveiro Labs'
];

export default function LandingPage({ onStart, onNavigateLegal }: LandingPageProps) {
  const { t } = useTranslation();
  useScrollReveal();

  const niches = t('landingExtra.niches', { returnObjects: true }) as Niche[];
  const cityNames = t('landingExtra.cities', { returnObjects: true }) as { lisboa: { name: string; suffix: string }; porto: { name: string; suffix: string }; braga: { name: string; suffix: string }; faro: { name: string; suffix: string } };
  const cities: City[] = [
    { id: 'lisboa', lat: '38.7223', lng: '-9.1393', ...cityNames.lisboa },
    { id: 'porto', lat: '41.1579', lng: '-8.6291', ...cityNames.porto },
    { id: 'braga', lat: '41.5454', lng: '-8.4265', ...cityNames.braga },
    { id: 'faro', lat: '37.0179', lng: '-7.9308', ...cityNames.faro }
  ];
  const featuresData = t('landingExtra.features', { returnObjects: true }) as Array<{ title: string; desc: string }>;
  const featureMeta = [
    { icon: MapPin, accent: 'gold' as const, span: 'lg' as const },
    { icon: Sparkles, accent: 'cyan' as const, span: 'sm' as const },
    { icon: MessageSquare, accent: 'gold' as const, span: 'sm' as const },
    { icon: Radar, accent: 'cyan' as const, span: 'sm' as const },
    { icon: FileText, accent: 'gold' as const, span: 'sm' as const },
    { icon: ShieldCheck, accent: 'cyan' as const, span: 'sm' as const }
  ];
  const features = featuresData.map((f, i) => ({ ...f, ...featureMeta[i] }));
  const howItWorksData = t('landingExtra.howItWorks', { returnObjects: true }) as Array<{ title: string; desc: string }>;
  const howItWorksMeta = [
    { n: '01', icon: ImageIcon },
    { n: '02', icon: Sparkles },
    { n: '03', icon: TrendingUp }
  ];
  const howItWorks = howItWorksData.map((h, i) => ({ ...h, ...howItWorksMeta[i] }));
  const testimonials = t('landingExtra.testimonials', { returnObjects: true }) as Array<{ name: string; role: string; initials: string; quote: string }>;
  const faqs = t('landingExtra.faqs', { returnObjects: true }) as Array<{ q: string; a: string }>;
  const productTourTabs = t('landingExtra.productTourTabs', { returnObjects: true }) as Array<{ id: string; title: string; desc: string }>;
  const productTourIcons: Record<string, LucideIcon> = {
    geoseo: MapPin,
    iawriter: FileText,
    reviews: MessageSquare,
    citations: Radar
  };
  const floatingBadges = t('landingExtra.floatingBadges', { returnObjects: true }) as { visibility: string; topPosition: string };
  const heroMockup = t('landingExtra.heroMockup', { returnObjects: true }) as Record<string, string>;
  const tourPreview = t('landingExtra.tourPreview', { returnObjects: true }) as any;

  const [isScrolled, setIsScrolled] = useState(false);
  const [isAnnual, setIsAnnual] = useState(true);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [activeProductTab, setActiveProductTab] = useState<'geoseo' | 'iawriter' | 'reviews' | 'citations'>('geoseo');
  const [selectedNiche, setSelectedNiche] = useState(niches[0].id);
  const [selectedCity, setSelectedCity] = useState(cities[0].id);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationStep, setSimulationStep] = useState(0);
  const [hasSimulated, setHasSimulated] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactWebsite, setContactWebsite] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [isSendingContact, setIsSendingContact] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [showCookieBanner, setShowCookieBanner] = useState(false);
  const [showCookieSettings, setShowCookieSettings] = useState(false);
  const [cookiePrefs, setCookiePrefs] = useState<CookieConsent>({
    essential: true,
    analytics: false,
    marketing: false,
    timestamp: ''
  });

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('conecta-rank-cookie-consent');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.timestamp) {
          setCookiePrefs((prev) => ({ ...prev, ...parsed }));
          return;
        }
      }
    } catch {}
    const timer = setTimeout(() => setShowCookieBanner(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const saveConsent = (prefs: CookieConsent) => {
    const data = { ...prefs, timestamp: new Date().toISOString() };
    localStorage.setItem('conecta-rank-cookie-consent', JSON.stringify(data));
    setCookiePrefs(data);
    setShowCookieBanner(false);
    setShowCookieSettings(false);
    if (data.analytics) {
      reinitPosthogIfConsented();
    }
  };

  const handleAcceptAll = () => {
    saveConsent({ essential: true, analytics: true, marketing: true, timestamp: '' });
  };

  const handleRejectAll = () => {
    saveConsent({ essential: true, analytics: false, marketing: false, timestamp: '' });
  };

  const updateCookiePref = (key: keyof CookieConsent, value: boolean) => {
    setCookiePrefs((prev) => ({ ...prev, [key]: value }));
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingContact(true);
    setTimeout(() => {
      setIsSendingContact(false);
      setContactSuccess(true);
      setContactName('');
      setContactEmail('');
      setContactWebsite('');
      setContactMessage('');
      setTimeout(() => setContactSuccess(false), 5000);
    }, 1500);
  };

  const handleSimulate = () => {
    setIsSimulating(true);
    setSimulationStep(1);
    setHasSimulated(false);
    setTimeout(() => setSimulationStep(2), 700);
    setTimeout(() => setSimulationStep(3), 1400);
    setTimeout(() => {
      setIsSimulating(false);
      setHasSimulated(true);
    }, 2200);
  };

  const scrollToSimulator = () => {
    document.getElementById('simulador')?.scrollIntoView({ behavior: 'smooth' });
  };

  const currentNicheObj = niches.find((n) => n.id === selectedNiche) || niches[0];
  const currentCityObj = cities.find((c) => c.id === selectedCity) || cities[0];

  return (
    <div className="min-h-screen bg-[#0a0e27] text-slate-100 font-sans relative overflow-x-hidden">

      <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
      <div className="fixed inset-0 bg-noise opacity-50 pointer-events-none z-0" />

      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#0a0e27]/80 backdrop-blur-xl border-b hairline'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="#top" className="flex items-center gap-2.5 group">
            <img
              src="/media__1780306494358.png"
              alt="Conecta Rank"
              className="h-8 w-auto max-w-[160px] object-contain select-none"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                document.getElementById('logo-fallback-landing')?.classList.remove('hidden');
              }}
            />
            <div id="logo-fallback-landing" className="hidden items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-[#FFB800] to-[#FFA000] flex items-center justify-center">
                <Zap className="h-4 w-4 text-[#0a0e27]" strokeWidth={2.5} />
              </div>
              <span className="text-[15px] font-extrabold tracking-tight text-white">
                Conecta<span className="text-[#FFB800]">Rank</span>
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">{t('landingExtra.navFeatures')}</a>
            <a href="#simulador" className="hover:text-white transition-colors">{t('landingExtra.navSimulator')}</a>
            <a href="#pricing" className="hover:text-white transition-colors">{t('landingExtra.navPricing')}</a>
            <a href="#faq" className="hover:text-white transition-colors">{t('landingExtra.navFaq')}</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <LanguageSelector />
            <button
              onClick={onStart}
              className="hidden sm:inline-flex h-9 px-4 rounded-lg text-slate-300 hover:text-white text-sm font-medium transition-colors"
            >
              {t('landingExtra.navLogin')}
            </button>
            <button
              onClick={onStart}
              className="inline-flex h-9 items-center gap-1.5 px-4 rounded-lg bg-white text-[#0a0e27] text-sm font-bold hover:bg-slate-200 transition-colors"
            >
              {t('landingExtra.navStart')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">

        <section className="relative pt-36 pb-24 md:pt-44 md:pb-32 overflow-hidden">
          <div className="absolute inset-0 bg-grid bg-grid-mask opacity-60 pointer-events-none" />
          <div className="absolute top-1/4 -left-32 h-96 w-96 bg-[#FFB800]/10 blur-[120px] rounded-full pointer-events-none" />
          <div className="absolute top-1/2 -right-32 h-96 w-96 bg-cyan-500/10 blur-[120px] rounded-full pointer-events-none" />

          <div className="relative max-w-7xl mx-auto px-6 lg:px-8 lg:grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-6 space-y-8 reveal">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border hairline bg-white/[0.03] backdrop-blur">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span className="text-[11px] font-medium text-slate-300 tracking-tight">
                  {t('landingExtra.heroBadge')}
                </span>
              </div>

              <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-white tracking-tight text-balance leading-[1.05]">
                {t('landingExtra.heroTitle1')}{' '}
                <span className="text-gradient-gold">{t('landingExtra.heroTitleHighlight')}</span>
                {t('landingExtra.heroTitle2')}
              </h1>

              <p className="text-lg text-slate-400 leading-relaxed max-w-xl text-pretty">
                {t('landingExtra.heroSubtitle')}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={onStart}
                  className="inline-flex h-12 items-center gap-2 px-6 rounded-xl bg-[#FFB800] text-[#0a0e27] font-bold hover:bg-[#FFC933] hover:shadow-lg hover:shadow-[#FFB800]/30 transition-all"
                >
                  {t('landingExtra.heroCta1')}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={scrollToSimulator}
                  className="inline-flex h-12 items-center gap-2 px-5 rounded-xl border hairline bg-white/[0.03] text-slate-200 font-medium hover:bg-white/[0.06] hover:border-white/10 transition-all group"
                >
                  <Play className="h-3.5 w-3.5 fill-slate-200 group-hover:fill-white" />
                  {t('landingExtra.heroCta2')}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-slate-500 pt-1">
                <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-400" /> {t('landingExtra.heroCheck1')}</span>
                <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-400" /> {t('landingExtra.heroCheck2')}</span>
                <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-400" /> {t('landingExtra.heroCheck3')}</span>
              </div>
            </div>

            <div className="lg:col-span-6 relative reveal reveal-delay-1">
              <div className="absolute -inset-4 bg-gradient-to-tr from-[#FFB800]/20 via-cyan-500/10 to-transparent blur-3xl opacity-60 pointer-events-none" />

              <div className="relative rounded-2xl border hairline bg-[#0f1535]/80 backdrop-blur-xl shadow-2xl shadow-black/40 overflow-hidden">
                <div className="flex items-center gap-1.5 px-4 py-3 border-b hairline bg-[#0a0e27]/60">
                  <div className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <div className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <div className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  <div className="ml-3 text-[11px] text-slate-500 font-mono">
                    conectarank.pt/dashboard/geo-seo-editor
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#FFB800]" />
                      <span className="text-sm font-semibold text-white">{heroMockup.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 bg-emerald-500/10 uppercase tracking-wider">
                      {heroMockup.ready}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg border hairline bg-[#0a0e27]/50 space-y-2">
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{heroMockup.exifGps}</span>
                      <div className="space-y-1 text-[10px] font-mono">
                        <div className="flex justify-between"><span className="text-slate-500">{heroMockup.lat}</span><span className="text-slate-200">38.7223° N</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">{heroMockup.lng}</span><span className="text-slate-200">-9.1393° W</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">{heroMockup.local}</span><span className="text-slate-200">{heroMockup.lisbon}</span></div>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg border hairline bg-[#0a0e27]/50 space-y-2">
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{heroMockup.iptcXmp}</span>
                      <div className="space-y-1 text-[10px] font-mono">
                        <div className="flex justify-between"><span className="text-slate-500">{heroMockup.copyright}</span><span className="text-slate-200">{heroMockup.cr}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">{heroMockup.keywords}</span><span className="text-[#FFB800]">{heroMockup.keywordsValue}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">{heroMockup.status}</span><span className="text-emerald-400 font-bold">{heroMockup.statusValue}</span></div>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg border border-[#FFB800]/20 bg-[#FFB800]/5 flex items-center gap-3">
                    <div className="h-8 w-8 rounded-md bg-[#FFB800]/15 flex items-center justify-center text-[#FFB800] text-[10px] font-extrabold">EXIF</div>
                    <div className="text-[11px] leading-snug">
                      <span className="text-white font-semibold block">{heroMockup.injectedTitle}</span>
                      <span className="text-slate-400">{heroMockup.injectedBody}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="hidden md:flex absolute -top-4 -left-4 lg:-left-6 items-center gap-2 px-3 py-2 rounded-xl border border-[#FFB800]/30 bg-[#0a0e27]/90 backdrop-blur shadow-lg shadow-[#FFB800]/10">
                <div className="h-2 w-2 rounded-full bg-[#FFB800] animate-pulse" />
                <span className="text-[11px] font-bold text-white">{floatingBadges.visibility}</span>
              </div>

              <div className="hidden md:flex absolute -bottom-4 -right-2 lg:-right-4 items-center gap-2 px-3 py-2 rounded-xl border border-emerald-500/30 bg-[#0a0e27]/90 backdrop-blur shadow-lg shadow-emerald-500/10">
                <Award className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-[11px] font-bold text-white">{floatingBadges.topPosition}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="py-10 border-y hairline">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <p className="text-center text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-6">
              {t('landingExtra.trustLabel')}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 md:gap-x-14">
              {trustLogos.map((logo) => (
                <span
                  key={logo}
                  className="text-base md:text-lg font-bold tracking-tight text-slate-500 hover:text-slate-200 transition-colors"
                >
                  {logo}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="py-28 md:py-36">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="max-w-3xl mb-16 reveal">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFB800] block mb-4">
                {t('landingExtra.sectionFeaturesLabel')}
              </span>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white tracking-tight text-balance leading-[1.05]">
                {t('landingExtra.sectionFeaturesTitle1')}{' '}
                <span className="text-gradient-gold">{t('landingExtra.sectionFeaturesTitle2')}</span>
              </h2>
              <p className="mt-5 text-lg text-slate-400 max-w-2xl text-pretty">
                {t('landingExtra.sectionFeaturesSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
              {features.map((f, idx) => {
                const Icon = f.icon;
                const isLarge = f.span === 'lg';
                const accentColor = f.accent === 'gold' ? 'text-[#FFB800]' : 'text-cyan-400';
                const accentBg = f.accent === 'gold' ? 'bg-[#FFB800]/10' : 'bg-cyan-500/10';
                const accentBorder = f.accent === 'gold' ? 'border-[#FFB800]/20' : 'border-cyan-500/20';
                return (
                  <div
                    key={f.title}
                    className={`group relative p-7 lg:p-8 rounded-2xl border hairline bg-[#0f1535]/40 hover:bg-[#0f1535]/70 transition-all duration-500 reveal ${
                      isLarge ? 'md:col-span-2 md:row-span-2' : ''
                    }`}
                    style={{ transitionDelay: `${idx * 60}ms` }}
                  >
                    <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${accentBg} ${accentBorder} border mb-5`}>
                      <Icon className={`h-5 w-5 ${accentColor}`} />
                    </div>
                    <h3 className={`font-bold text-white tracking-tight mb-2 ${isLarge ? 'text-2xl md:text-3xl' : 'text-lg'}`}>
                      {f.title}
                    </h3>
                    <p className={`text-slate-400 leading-relaxed ${isLarge ? 'text-base max-w-md' : 'text-sm'}`}>
                      {f.desc}
                    </p>
                    {isLarge && (
                      <div className="mt-8 grid grid-cols-3 gap-2 max-w-md">
                        {['EXIF', 'IPTC', 'XMP'].map((tag, i) => (
                          <div
                            key={tag}
                            className="p-3 rounded-lg border hairline bg-[#0a0e27]/40 text-center text-[10px] font-mono tracking-wider text-slate-300"
                          >
                            <div className={`h-1 w-6 mx-auto rounded-full mb-1.5 ${i === 0 ? 'bg-[#FFB800]' : i === 1 ? 'bg-emerald-400' : 'bg-cyan-400'}`} />
                            {tag}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-20 md:py-24 border-y hairline bg-[#0a0e27]/40">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-y-10 gap-x-6">
              {[
                { icon: TrendingUp, value: '+320%', label: t('landingExtra.statVisibility'), color: 'text-[#FFB800]' },
                { icon: Phone, value: '+280%', label: t('landingExtra.statCalls'), color: 'text-cyan-400' },
                { icon: Navigation, value: '+250%', label: t('landingExtra.statDirections'), color: 'text-emerald-400' },
                { icon: MessageSquare, value: '+200%', label: t('landingExtra.statReviews'), color: 'text-[#FFB800]' }
              ].map((stat) => (
                <div key={stat.label} className="text-center space-y-2 reveal">
                  <stat.icon className={`h-5 w-5 mx-auto ${stat.color}`} />
                  <p className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">{stat.value}</p>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">{stat.label}</p>
                </div>
              ))}
            </div>
            <p className="text-center text-[11px] text-slate-600 mt-10 font-mono">
              {t('landingExtra.sectionStatsFootnote')}
            </p>
          </div>
        </section>

        <section className="py-28 md:py-36">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 reveal">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFB800] block mb-4">
                {t('landingExtra.sectionProductLabel')}
              </span>
              <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight text-balance leading-[1.05]">
                {t('landingExtra.sectionProductTitle')}
              </h2>
              <p className="mt-5 text-lg text-slate-400 text-pretty">
                {t('landingExtra.sectionProductSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 space-y-3">
                {productTourTabs.map((tab) => {
                  const Icon = productTourIcons[tab.id];
                  const active = activeProductTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveProductTab(tab.id as typeof activeProductTab)}
                      className={`group w-full text-left p-5 rounded-2xl border transition-all duration-300 reveal ${
                        active
                          ? 'bg-white/[0.04] border-white/10 shadow-lg'
                          : 'bg-transparent hairline hover:border-white/10 hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          active ? 'bg-[#FFB800] text-[#0a0e27]' : 'bg-white/5 text-slate-400 group-hover:text-slate-200'
                        }`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-white">{tab.title}</h3>
                            <ChevronRight className={`h-4 w-4 transition-all ${active ? 'text-[#FFB800] translate-x-0 opacity-100' : '-translate-x-1 opacity-0'}`} />
                          </div>
                          <p className="text-sm text-slate-400 mt-1 leading-relaxed">{tab.desc}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 reveal reveal-delay-1">
                <div className="relative h-full rounded-2xl border hairline bg-[#0f1535]/40 overflow-hidden">
                  <div className="flex items-center gap-1.5 px-4 py-3 border-b hairline bg-[#0a0e27]/60">
                    <div className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                    <div className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                    <div className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                    <span className="ml-3 text-[11px] text-slate-500 font-mono">
                      {activeProductTab === 'geoseo' && 'conectarank.pt/dashboard/geo-seo-editor'}
                      {activeProductTab === 'iawriter' && 'conectarank.pt/dashboard/artigos-ia'}
                      {activeProductTab === 'reviews' && 'conectarank.pt/dashboard/avaliacoes'}
                      {activeProductTab === 'citations' && 'conectarank.pt/dashboard/citations-scanner'}
                    </span>
                  </div>

                  <div className="p-6 md:p-8 min-h-[420px]">
                    {activeProductTab === 'geoseo' && (
                      <div className="space-y-6 animate-fadeIn">
                        <div className="flex justify-between items-center">
                          <div>
                            <h5 className="text-sm font-bold text-white flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-[#FFB800]" /> {tourPreview.geoseo.title}
                            </h5>
                            <p className="text-[11px] text-slate-500 mt-0.5">{tourPreview.geoseo.subtitle}</p>
                          </div>
                          <span className="text-[10px] font-mono text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 bg-emerald-500/10 uppercase tracking-wider">{tourPreview.geoseo.ready}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl border hairline bg-[#0a0e27]/40 space-y-2">
                            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{heroMockup.exifGps}</span>
                            <div className="space-y-1.5 text-[11px] font-mono">
                              <div className="flex justify-between"><span className="text-slate-500">{tourPreview.geoseo.latitude}</span><span className="text-slate-200">38.7223° N</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">{tourPreview.geoseo.longitude}</span><span className="text-slate-200">-9.1393° W</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">{tourPreview.geoseo.locality}</span><span className="text-slate-200">{tourPreview.geoseo.localityValue}</span></div>
                            </div>
                          </div>
                          <div className="p-4 rounded-xl border hairline bg-[#0a0e27]/40 space-y-2">
                            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{heroMockup.iptcXmp}</span>
                            <div className="space-y-1.5 text-[11px] font-mono">
                              <div className="flex justify-between"><span className="text-slate-500">{tourPreview.geoseo.copyright}</span><span className="text-slate-200">{heroMockup.crFull}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">{tourPreview.geoseo.keywords}</span><span className="text-[#FFB800]">{tourPreview.geoseo.keywordsValue}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">{tourPreview.geoseo.status}</span><span className="text-emerald-400 font-bold">{tourPreview.geoseo.statusValue}</span></div>
                            </div>
                          </div>
                        </div>
                        <div className="p-4 rounded-xl border border-[#FFB800]/20 bg-[#FFB800]/5 flex items-center gap-3">
                          <div className="h-9 w-9 rounded-md bg-[#FFB800]/15 flex items-center justify-center text-[#FFB800] text-[10px] font-extrabold">EXIF</div>
                          <div className="text-[12px] leading-snug">
                            <span className="text-white font-semibold block">{tourPreview.geoseo.successTitle}</span>
                            <span className="text-slate-400">{tourPreview.geoseo.successBody}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeProductTab === 'iawriter' && (
                      <div className="space-y-5 animate-fadeIn">
                        <div className="flex justify-between items-center">
                          <div>
                            <h5 className="text-sm font-bold text-white flex items-center gap-2">
                              <FileText className="h-4 w-4 text-[#FFB800]" /> {tourPreview.iawriter.title}
                            </h5>
                            <p className="text-[11px] text-slate-500 mt-0.5">{tourPreview.iawriter.subtitle}</p>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">{tourPreview.iawriter.charCount}</span>
                        </div>
                        <div className="p-5 rounded-xl border hairline bg-[#0a0e27]/40 space-y-3">
                          <span className="text-[9px] font-mono text-[#FFB800] uppercase tracking-wider">{tourPreview.iawriter.sectionLabel}</span>
                          <p className="text-[13px] text-slate-200 leading-relaxed" dangerouslySetInnerHTML={{ __html: tourPreview.iawriter.body }} />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {tourPreview.iawriter.tags.map((tag: string) => (
                            <span key={tag} className="text-[10px] font-mono bg-[#0a0e27] border hairline text-slate-300 px-2.5 py-1 rounded-md">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeProductTab === 'reviews' && (
                      <div className="space-y-4 animate-fadeIn">
                        <div className="flex justify-between items-center">
                          <div>
                            <h5 className="text-sm font-bold text-white flex items-center gap-2">
                              <MessageSquare className="h-4 w-4 text-[#FFB800]" /> {tourPreview.reviews.title}
                            </h5>
                            <p className="text-[11px] text-slate-500 mt-0.5">{tourPreview.reviews.subtitle}</p>
                          </div>
                          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1"><Star className="h-3 w-3 fill-emerald-400" /> {tourPreview.reviews.rating}</span>
                        </div>
                        <div className="p-4 rounded-xl border hairline bg-[#0a0e27]/40 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{tourPreview.reviews.author}</span>
                            <span className="text-[10px] font-mono text-slate-500">{tourPreview.reviews.timeAgo}</span>
                          </div>
                          <p className="text-[12px] text-slate-400">{tourPreview.reviews.reviewBody}</p>
                        </div>
                        <div className="p-4 rounded-xl border border-[#FFB800]/20 bg-[#FFB800]/5 space-y-2">
                          <span className="text-[9px] font-mono text-[#FFB800] uppercase tracking-widest">{tourPreview.reviews.replyLabel}</span>
                          <p className="text-[12px] text-slate-200 leading-relaxed">
                            {tourPreview.reviews.replyBody}
                          </p>
                        </div>
                      </div>
                    )}

                    {activeProductTab === 'citations' && (
                      <div className="space-y-4 animate-fadeIn">
                        <div className="flex justify-between items-center">
                          <div>
                            <h5 className="text-sm font-bold text-white flex items-center gap-2">
                              <Radar className="h-4 w-4 text-[#FFB800]" /> {tourPreview.citations.title}
                            </h5>
                            <p className="text-[11px] text-slate-500 mt-0.5">{tourPreview.citations.subtitle}</p>
                          </div>
                          <span className="text-[10px] font-mono text-amber-400 px-2 py-0.5 rounded border border-amber-500/20 bg-amber-500/10 uppercase tracking-wider">{tourPreview.citations.actionRequired}</span>
                        </div>
                        <div className="space-y-2">
                          {tourPreview.citations.rows.map((row: { name: string; status: string }, i: number) => (
                            <div key={row.name} className="p-3.5 rounded-xl border hairline bg-[#0a0e27]/40 flex justify-between items-center text-[12px]">
                              <span className="font-semibold text-slate-200">{row.name}</span>
                              <span className={`font-mono text-[11px] ${i === 0 ? 'text-emerald-400' : i === 1 ? 'text-rose-400' : 'text-slate-500'}`}>
                                {row.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 md:py-24 border-y hairline bg-[#0a0e27]/40">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 reveal">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFB800] block mb-4">
                {t('landingExtra.sectionHowLabel')}
              </span>
              <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight text-balance leading-[1.05]">
                {t('landingExtra.sectionHowTitle')}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 relative">
              <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
              {howItWorks.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.n}
                    className="relative reveal"
                    style={{ transitionDelay: `${idx * 100}ms` }}
                  >
                    <div className="flex md:flex-col items-start md:items-center text-left md:text-center gap-5 md:gap-4">
                      <div className="relative shrink-0">
                        <div className="h-24 w-24 rounded-2xl border hairline bg-[#0f1535]/60 flex items-center justify-center">
                          <Icon className="h-8 w-8 text-[#FFB800]" />
                        </div>
                        <span className="absolute -top-2 -right-2 h-6 px-2 rounded-full bg-[#0a0e27] border border-[#FFB800]/30 text-[10px] font-mono font-bold text-[#FFB800] flex items-center justify-center">
                          {step.n}
                        </span>
                      </div>
                      <div className="flex-1 md:max-w-xs">
                        <h3 className="text-xl font-bold text-white tracking-tight mb-2">{step.title}</h3>
                        <p className="text-sm text-slate-400 leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="simulador" className="py-28 md:py-36">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16 reveal">
              <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 block mb-4">
                {t('landingExtra.sectionSimulatorLabel')}
              </span>
              <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight text-balance leading-[1.05]">
                {t('landingExtra.sectionSimulatorTitle')}
              </h2>
              <p className="mt-5 text-lg text-slate-400 text-pretty">
                {t('landingExtra.sectionSimulatorSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 p-6 rounded-2xl border hairline bg-[#0f1535]/40 space-y-6 reveal">
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block mb-3">
                    {t('landingExtra.simulatorNicheLabel')}
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {niches.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => { setSelectedNiche(n.id); setHasSimulated(false); }}
                        className={`px-4 py-3 rounded-xl text-left text-sm font-medium transition-all border ${
                          selectedNiche === n.id
                            ? 'bg-[#FFB800]/10 border-[#FFB800]/40 text-white'
                            : 'bg-[#0a0e27]/30 hairline text-slate-400 hover:border-white/10 hover:text-slate-200'
                        }`}
                      >
                        {n.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block mb-3">
                    {t('landingExtra.simulatorCityLabel')}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {cities.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => { setSelectedCity(c.id); setHasSimulated(false); }}
                        className={`px-3 py-2.5 rounded-lg text-center text-sm font-medium transition-all border ${
                          selectedCity === c.id
                            ? 'bg-[#FFB800]/10 border-[#FFB800]/40 text-white'
                            : 'bg-[#0a0e27]/30 hairline text-slate-400 hover:border-white/10 hover:text-slate-200'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleSimulate}
                  disabled={isSimulating}
                  className={`w-full h-12 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                    isSimulating
                      ? 'bg-white/5 border hairline text-slate-500 cursor-not-allowed'
                      : 'bg-[#FFB800] text-[#0a0e27] hover:bg-[#FFC933] hover:shadow-lg hover:shadow-[#FFB800]/30'
                  }`}
                >
                    {isSimulating ? (
                    <>
                      <div className="h-4 w-4 border-2 border-[#0a0e27] border-t-transparent rounded-full animate-spin" />
                      <span>
                        {simulationStep === 1 && t('landingExtra.simulatorStep1')}
                        {simulationStep === 2 && t('landingExtra.simulatorStep2')}
                        {simulationStep === 3 && t('landingExtra.simulatorStep3')}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>{t('landingExtra.simulatorButton')}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="lg:col-span-8 reveal reveal-delay-1">
                {!isSimulating && !hasSimulated ? (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-[#0f1535]/30 p-12 md:p-16 text-center flex flex-col items-center justify-center space-y-4 min-h-[460px]">
                    <div className="h-14 w-14 rounded-2xl border hairline bg-white/[0.03] flex items-center justify-center">
                      <Radar className="h-6 w-6 text-[#FFB800] animate-pulse" />
                    </div>
                    <h3 className="text-lg font-bold text-white">{t('landingExtra.simulatorEmptyTitle')}</h3>
                    <p className="text-sm text-slate-500 max-w-sm leading-relaxed">
                      {t('landingExtra.simulatorEmptyDesc')} <span className="text-slate-300 font-semibold">{t('landingExtra.simulatorButton')}</span>.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[460px] animate-fadeIn">
                    <div className="rounded-2xl border hairline bg-[#0f1535]/30 overflow-hidden flex flex-col">
                      <div className="p-4 border-b hairline bg-rose-500/[0.04] flex items-center justify-between">
                        <span className="text-[10px] font-mono text-rose-400 uppercase tracking-wider">{t('landingExtra.simBefore')}</span>
                        <span className="text-[10px] font-mono text-rose-400">{t('landingExtra.simScoreBefore')}</span>
                      </div>
                      <div className="p-5 space-y-4 text-left flex-1">
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{t('landingExtra.simFileLabel')}</span>
                          <div className="text-[11px] font-mono bg-[#0a0e27] p-2.5 rounded-lg border hairline text-rose-300 break-all">
                            {currentNicheObj.titleBefore}
                          </div>
                          <p className="text-[10px] text-slate-500 leading-relaxed">{currentNicheObj.descBefore}</p>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{t('landingExtra.simMetadata')}</span>
                          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                            <div className="bg-[#0a0e27] p-2 rounded-lg border hairline text-slate-500">EXIF <span className="text-rose-400">{t('landingExtra.simEmpty')}</span></div>
                            <div className="bg-[#0a0e27] p-2 rounded-lg border hairline text-slate-500">IPTC <span className="text-rose-400">{t('landingExtra.simNoTag')}</span></div>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{t('landingExtra.simPositioning')}</span>
                          <div className="flex items-center gap-2.5 bg-[#0a0e27] p-3 rounded-lg border hairline">
                            <div className="h-7 w-7 rounded-md bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 text-xs font-bold">#14</div>
                            <span className="text-[12px] text-slate-400">{t('landingExtra.simOffscreen')}</span>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{t('landingExtra.simGenericCopy')}</span>
                          <div className="p-3 bg-[#0a0e27] rounded-lg border hairline text-[10px] text-slate-500 italic leading-relaxed">
                            {t('landingExtra.simGenericCopyText')}
                          </div>
                        </div>
                      </div>
                      <div className="p-3 bg-[#0a0e27] border-t hairline text-[10px] text-slate-600 text-center font-mono">
                        {t('landingExtra.simFooterBefore')}
                      </div>
                    </div>

                    <div className={`rounded-2xl border overflow-hidden flex flex-col transition-all duration-500 ${
                      isSimulating ? 'opacity-40 hairline' : 'border-[#FFB800]/30 bg-[#FFB800]/[0.03] shadow-xl shadow-[#FFB800]/5'
                    }`}>
                      <div className="p-4 border-b hairline bg-[#FFB800]/[0.06] flex items-center justify-between">
                        <span className="text-[10px] font-mono text-[#FFB800] uppercase tracking-wider flex items-center gap-1">
                          <Sparkles className="h-3 w-3" /> {t('landingExtra.simProHeader')}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400">{t('landingExtra.simScoreAfter')}</span>
                      </div>
                      <div className="p-5 space-y-4 text-left flex-1">
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-[#FFB800] uppercase tracking-wider">{t('landingExtra.simFileOptimized')}</span>
                          <div className="text-[11px] font-mono bg-[#0a0e27] p-2.5 rounded-lg border border-[#FFB800]/30 text-[#FFD700] flex items-center justify-between gap-2">
                            <span className="break-all">{currentNicheObj.titleAfter}</span>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          </div>
                          <p className="text-[10px] text-slate-400 leading-relaxed">{t('landingExtra.simOptimizedDesc')}</p>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-[#FFB800] uppercase tracking-wider">{t('landingExtra.simGeoSignals')}</span>
                          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                            <div className="bg-[#0a0e27]/80 p-2 rounded-lg border border-[#FFB800]/20">
                              <div className="text-slate-500">GPS</div>
                              <div className="text-emerald-400">{currentCityObj.lat}, {currentCityObj.lng}</div>
                            </div>
                            <div className="bg-[#0a0e27]/80 p-2 rounded-lg border border-[#FFB800]/20">
                              <div className="text-slate-500">IPTC</div>
                              <div className="text-emerald-400">{t('landingExtra.simGeoOk')}</div>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-[#FFB800] uppercase tracking-wider">{t('landingExtra.simPositioning')}</span>
                          <div className="flex items-center gap-2.5 bg-[#0a0e27]/80 p-3 rounded-lg border border-[#FFB800]/30">
                            <div className="h-7 w-7 rounded-md bg-[#FFB800]/20 border border-[#FFB800]/50 flex items-center justify-center text-white text-xs font-bold">#1</div>
                            <span className="text-[12px] text-white font-bold flex items-center gap-1">
                              {t('landingExtra.simTopMaps')} <Award className="h-3.5 w-3.5 text-[#FFB800]" />
                            </span>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-[#FFB800] uppercase tracking-wider">{t('landingExtra.simAiCopy')}</span>
                          <div
                            className="p-3 bg-[#0a0e27] rounded-lg border border-[#FFB800]/20 text-[10px] text-slate-200 leading-relaxed whitespace-pre-wrap"
                            dangerouslySetInnerHTML={{ __html: currentNicheObj.copytext }}
                          />
                        </div>
                      </div>
                      <div className="p-3 bg-[#FFB800]/[0.06] border-t hairline text-[10px] text-[#FFB800] text-center font-mono font-semibold flex items-center justify-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-emerald-400" /> {t('landingExtra.simFooterAfter')}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="py-24 md:py-32 border-y hairline bg-[#0a0e27]/40">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {testimonials.map((tm, idx) => (
                <div
                  key={tm.name}
                  className="p-7 rounded-2xl border hairline bg-[#0f1535]/40 hover:border-white/10 transition-all duration-500 reveal flex flex-col"
                  style={{ transitionDelay: `${idx * 80}ms` }}
                >
                  <div className="flex items-center gap-0.5 text-[#FFB800] mb-5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-[#FFB800] text-[#FFB800]" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed flex-1">
                    "{tm.quote}"
                  </p>
                  <div className="flex items-center gap-3 pt-5 mt-5 border-t hairline">
                    <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-[#FFB800] to-[#FFA000] flex items-center justify-center text-[#0a0e27] text-xs font-extrabold">
                      {tm.initials}
                    </div>
                    <div>
                      <h5 className="text-sm font-bold text-white">{tm.name}</h5>
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">{tm.role}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pricing" className="py-28 md:py-36">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14 reveal">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFB800] block mb-4">
                {t('landingExtra.sectionPricingLabel')}
              </span>
              <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight text-balance leading-[1.05]">
                {t('landingExtra.sectionPricingTitle')}
              </h2>
              <p className="mt-5 text-lg text-slate-400 text-pretty">
                {t('landingExtra.sectionPricingSubtitle')}
              </p>

              <div className="inline-flex items-center gap-1 p-1 rounded-xl border hairline bg-[#0f1535]/40 mt-8">
                <button
                  onClick={() => setIsAnnual(false)}
                  className={`px-5 h-10 rounded-lg text-sm font-semibold transition-all ${
                    !isAnnual ? 'bg-white text-[#0a0e27]' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t('landingExtra.pricingMonthly')}
                </button>
                <button
                  onClick={() => setIsAnnual(true)}
                  className={`px-5 h-10 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 ${
                    isAnnual ? 'bg-white text-[#0a0e27]' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t('landingExtra.pricingAnnual')}
                  <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">{t('landingExtra.pricingDiscount')}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <div className="p-8 rounded-2xl border hairline bg-[#0f1535]/40 hover:border-white/10 transition-all duration-300 reveal flex flex-col">
                <div className="space-y-5 flex-1">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200">{t('landingExtra.starterName')}</h3>
                    <p className="text-sm text-slate-500 mt-1">{t('landingExtra.starterDesc')}</p>
                  </div>
                  <div className="flex items-baseline">
                    <span className="text-5xl font-extrabold text-white tracking-tight">€0</span>
                    <span className="text-sm text-slate-500 ml-2">{t('landingExtra.starterForever')}</span>
                  </div>
                  <ul className="space-y-3 pt-2 text-sm">
                    {[
                      { ok: true, text: t('landingExtra.starterF1') },
                      { ok: true, text: t('landingExtra.starterF2') },
                      { ok: true, text: t('landingExtra.starterF3') },
                      { ok: false, text: t('landingExtra.starterF4') },
                      { ok: false, text: t('landingExtra.starterF5') }
                    ].map((f) => (
                      <li key={f.text} className={`flex items-center gap-2.5 ${f.ok ? 'text-slate-300' : 'text-slate-600 line-through'}`}>
                        {f.ok ? (
                          <Check className="h-4 w-4 text-[#FFB800] shrink-0" />
                        ) : (
                          <X className="h-4 w-4 shrink-0" />
                        )}
                        <span>{f.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={onStart}
                  className="mt-6 w-full h-12 rounded-xl border hairline bg-white/[0.03] hover:bg-white/[0.06] text-slate-200 font-semibold transition-colors"
                >
                  {t('landingExtra.starterCta')}
                </button>
              </div>

              <div className="relative p-8 rounded-2xl border border-[#FFB800]/30 bg-gradient-to-br from-[#FFB800]/[0.08] to-[#0a0e27] shadow-2xl shadow-[#FFB800]/5 hover:border-[#FFB800]/50 transition-all duration-300 reveal reveal-delay-1 flex flex-col">
                <span className="absolute -top-3 right-6 bg-[#FFB800] text-[#0a0e27] rounded-full px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 shadow-md shadow-[#FFB800]/30">
                  <Sparkles className="h-3 w-3" /> {t('landingExtra.proRecommended')}
                </span>
                <div className="space-y-5 flex-1">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-lg font-bold text-white">{t('landingExtra.proName')}</h3>
                      <span className="text-[9px] font-mono font-bold text-[#FFB800] bg-[#FFB800]/15 border border-[#FFB800]/30 px-2 py-0.5 rounded-full uppercase tracking-wider">{t('landingExtra.proBadge')}</span>
                    </div>
                    <p className="text-sm text-slate-400 mt-1">{t('landingExtra.proDesc')}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-baseline">
                      <span className="text-5xl font-extrabold text-white tracking-tight">
                        {isAnnual ? '€239' : '€29'}
                      </span>
                      <span className="text-sm text-slate-400 ml-2">
                        {isAnnual ? t('landingExtra.proYear') : t('landingExtra.proMonth')}
                      </span>
                    </div>
                    {isAnnual && (
                      <p className="text-[11px] text-emerald-400 font-mono">{t('landingExtra.proAnnualNote')}</p>
                    )}
                  </div>
                  <ul className="space-y-3 pt-2 text-sm">
                    {[
                      t('landingExtra.proF1'),
                      t('landingExtra.proF2'),
                      t('landingExtra.proF3'),
                      t('landingExtra.proF4'),
                      t('landingExtra.proF5')
                    ].map((text) => (
                      <li key={text} className="flex items-center gap-2.5 text-slate-200">
                        <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                        <span className="font-medium">{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={onStart}
                  className="mt-6 w-full h-12 rounded-xl bg-[#FFB800] hover:bg-[#FFC933] text-[#0a0e27] font-bold transition-all hover:shadow-lg hover:shadow-[#FFB800]/30 flex items-center justify-center gap-2"
                >
                  {t('landingExtra.proCta')} <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="py-28 md:py-36 border-t hairline">
          <div className="max-w-3xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-14 reveal">
              <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 block mb-4">
                {t('landingExtra.sectionFaqLabel')}
              </span>
              <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight text-balance leading-[1.05]">
                {t('landingExtra.sectionFaqTitle')}
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((item, idx) => {
                const isOpen = activeFaq === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border hairline bg-[#0f1535]/30 overflow-hidden reveal"
                    style={{ transitionDelay: `${idx * 60}ms` }}
                  >
                    <button
                      onClick={() => setActiveFaq(isOpen ? null : idx)}
                      className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors"
                    >
                      <span className="text-base font-semibold text-white">{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180 text-[#FFB800]' : 'text-slate-500'
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 pt-1 text-sm text-slate-400 leading-relaxed border-t hairline animate-fadeIn whitespace-pre-wrap">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="contacto" className="py-28 md:py-36 border-t hairline">
          <div className="max-w-3xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12 reveal">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFB800] block mb-4">
                {t('landingExtra.sectionContactLabel')}
              </span>
              <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight text-balance leading-[1.05]">
                {t('landingExtra.sectionContactTitle')}
              </h2>
              <p className="mt-5 text-lg text-slate-400 text-pretty">
                {t('landingExtra.sectionContactSubtitle')}
              </p>
            </div>

            <div className="p-7 md:p-9 rounded-2xl border hairline bg-[#0f1535]/40 reveal">
              {contactSuccess ? (
                <div className="p-6 border border-emerald-500/20 bg-emerald-500/[0.06] rounded-2xl text-center space-y-3 animate-fadeIn">
                  <div className="h-12 w-12 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400">
                    <Check className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{t('landingExtra.contactSuccessTitle')}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed max-w-md mx-auto">
                    {t('landingExtra.contactSuccessBody')}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-5 text-left">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">{t('landingExtra.contactNameLabel')}</label>
                      <input
                        type="text"
                        required
                        placeholder={t('landingExtra.contactNamePlaceholder')}
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className="w-full h-11 bg-[#0a0e27] border hairline rounded-lg px-4 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#FFB800]/50 focus:ring-1 focus:ring-[#FFB800]/20 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">{t('landingExtra.contactEmailLabel')}</label>
                      <input
                        type="email"
                        required
                        placeholder={t('landingExtra.contactEmailPlaceholder')}
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="w-full h-11 bg-[#0a0e27] border hairline rounded-lg px-4 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#FFB800]/50 focus:ring-1 focus:ring-[#FFB800]/20 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">{t('landingExtra.contactWebsiteLabel')}</label>
                    <input
                      type="url"
                      placeholder={t('landingExtra.contactWebsitePlaceholder')}
                      value={contactWebsite}
                      onChange={(e) => setContactWebsite(e.target.value)}
                      className="w-full h-11 bg-[#0a0e27] border hairline rounded-lg px-4 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#FFB800]/50 focus:ring-1 focus:ring-[#FFB800]/20 transition-all font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">{t('landingExtra.contactMessageLabel')}</label>
                    <textarea
                      required
                      rows={4}
                      placeholder={t('landingExtra.contactMessagePlaceholder')}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      className="w-full bg-[#0a0e27] border hairline rounded-lg px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#FFB800]/50 focus:ring-1 focus:ring-[#FFB800]/20 transition-all resize-none"
                    />
                  </div>

                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    {t('landingExtra.contactPrivacyNote')}{' '}
                    <button type="button" onClick={() => onNavigateLegal('privacy')} className="text-[#FFB800] hover:underline font-semibold">
                      {t('landingExtra.contactPrivacyLink')}
                    </button>{' '}
                    {t('landingExtra.contactPrivacySuffix')}
                  </p>

                  <button
                    type="submit"
                    disabled={isSendingContact}
                    className="w-full h-12 rounded-xl bg-[#FFB800] hover:bg-[#FFC933] text-[#0a0e27] font-bold transition-all hover:shadow-lg hover:shadow-[#FFB800]/30 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSendingContact ? (
                      <>
                        <div className="h-4 w-4 border-2 border-[#0a0e27] border-t-transparent rounded-full animate-spin" />
                        <span>{t('landingExtra.contactSending')}</span>
                      </>
                    ) : (
                      <>
                        <Mail className="h-4 w-4" />
                        <span>{t('landingExtra.contactSubmit')}</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        <section className="py-24 md:py-32 border-t hairline">
          <div className="max-w-5xl mx-auto px-6 lg:px-8">
            <div className="relative p-10 md:p-16 rounded-3xl border border-[#FFB800]/20 bg-gradient-to-br from-[#FFB800]/[0.08] to-[#0a0e27] text-center space-y-7 overflow-hidden reveal">
              <div className="absolute top-0 right-0 h-72 w-72 bg-[#FFB800]/10 blur-[80px] rounded-full pointer-events-none" />
              <div className="absolute bottom-0 left-0 h-72 w-72 bg-cyan-500/[0.06] blur-[80px] rounded-full pointer-events-none" />

              <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight text-balance leading-[1.05] relative">
                {t('landingExtra.ctaTitle1')} <span className="text-gradient-gold">{t('landingExtra.ctaTitleHighlight')}</span>{t('landingExtra.ctaTitle2')}
              </h2>
              <p className="text-slate-400 max-w-xl mx-auto leading-relaxed relative">
                {t('landingExtra.ctaSubtitle')}
              </p>

              <button
                onClick={onStart}
                className="relative inline-flex h-12 items-center gap-2 px-7 rounded-xl bg-[#FFB800] hover:bg-[#FFC933] text-[#0a0e27] font-bold hover:shadow-xl hover:shadow-[#FFB800]/30 transition-all"
              >
                {t('landingExtra.ctaButton')} <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 pt-2 text-[10px] font-mono uppercase tracking-widest text-slate-500 relative">
                <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-400" /> {t('landingExtra.ctaCheck1')}</span>
                <span className="flex items-center gap-1.5"><Award className="h-4 w-4 text-[#FFB800]" /> {t('landingExtra.ctaCheck2')}</span>
                <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-400" /> {t('landingExtra.ctaCheck3')}</span>
              </div>
            </div>
          </div>
        </section>

        <footer className="border-t hairline">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-2.5">
                <img
                  src="/media__1780306494358.png"
                  alt="Conecta Rank"
                  className="h-6 w-auto max-w-[120px] object-contain select-none"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    document.getElementById('logo-fallback-footer')?.classList.remove('hidden');
                  }}
                />
                <div id="logo-fallback-footer" className="hidden items-center gap-1.5">
                  <Zap className="h-4 w-4 text-[#FFB800]" strokeWidth={2.5} />
                  <span className="text-sm font-extrabold text-white">
                    Conecta<span className="text-[#FFB800]">Rank</span>
                  </span>
                </div>
                <span className="text-xs text-slate-500 ml-2">{t('landingExtra.footerCopyright')}</span>
              </div>
              <div className="flex items-center gap-6 text-xs text-slate-400 font-medium">
                <button onClick={() => onNavigateLegal('terms')} className="hover:text-slate-200 transition-colors">{t('landingExtra.footerTerms')}</button>
                <button onClick={() => onNavigateLegal('privacy')} className="hover:text-slate-200 transition-colors">{t('landingExtra.footerPrivacy')}</button>
              </div>
            </div>
          </div>
        </footer>
      </main>

      <a
        href="https://wa.me/351920675180?text=Ol%C3%A1%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20Conecta%20Rank%20Geo-SEO."
        target="_blank"
        rel="noopener noreferrer"
        className={`fixed right-6 z-40 bg-emerald-500 hover:bg-emerald-400 text-white p-4 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 flex items-center justify-center border border-emerald-400/30 group hover:shadow-emerald-500/25 ${
          showCookieBanner ? 'bottom-28 md:bottom-24' : 'bottom-6'
        }`}
        title={t('landingExtra.whatsappTitle')}
      >
        <svg
          className="h-6 w-6 fill-current"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008 0c3.202.001 6.212 1.248 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 12.003-2.002-.001-3.973-.5-5.813-1.453L0 24zm6.59-4.846c1.785 1.059 3.556 1.637 5.419 1.638 5.418-.004 9.828-4.417 9.832-9.835.002-2.624-1.022-5.09-2.885-6.957C17.13 2.132 14.659.98 12.004.98c-5.422 0-9.833 4.413-9.837 9.831-.001 1.93.51 3.813 1.48 5.482L2.684 20.91l4.963-1.303z" />
          <path d="M12.004 1.96c-4.883 0-8.854 3.97-8.857 8.856-.002 1.737.458 3.43 1.332 4.936l.243.418-1.002 3.66 3.748-.983.407.241c1.442.856 3.09 1.308 4.78 1.31h.005c4.88 0 8.853-3.973 8.856-8.86.002-2.365-.918-4.587-2.593-6.264C16.924 2.88 14.536 1.96 12.004 1.96zm4.72 12.18c-.258-.129-1.528-.755-1.764-.842-.236-.086-.407-.129-.578.129-.172.259-.665.842-.815 1.015-.15.172-.3.193-.558.064-.258-.129-1.09-.402-2.077-1.28-.767-.684-1.285-1.53-1.436-1.788-.15-.258-.016-.398.113-.526.116-.116.258-.3.387-.45.13-.15.172-.258.258-.43.086-.172.043-.323-.021-.452-.065-.129-.579-1.396-.793-1.91-.208-.5-.436-.432-.578-.439-.149-.007-.322-.007-.493-.007-.172 0-.45.064-.686.301-.236.236-.9.88-.9 2.147 0 1.267.922 2.49 1.05 2.661.13.172 1.815 2.772 4.398 3.887.615.265 1.095.423 1.468.541.618.196 1.18.169 1.625.102.497-.075 1.528-.624 1.742-1.226.215-.602.215-1.118.15-1.226-.064-.108-.236-.15-.494-.28z" />
        </svg>
      </a>

      {showCookieBanner && !showCookieSettings && (
        <div className="fixed bottom-0 inset-x-0 z-50 p-4 md:p-6 bg-[#0a0e27]/95 border-t hairline backdrop-blur-xl flex flex-col md:flex-row items-center justify-between gap-4 animate-fadeIn shadow-2xl shadow-black/50">
          <div className="space-y-1.5 text-center md:text-left max-w-3xl">
            <h4 className="text-[10px] font-mono uppercase tracking-widest text-white flex items-center justify-center md:justify-start gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#FFB800]" /> {t('landingExtra.cookieTitle')}
            </h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {t('landingExtra.cookieBody')}{' '}
              <button type="button" onClick={() => onNavigateLegal('privacy')} className="text-[#FFB800] hover:underline font-semibold">
                {t('landingExtra.footerPrivacy')}
              </button>.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setShowCookieSettings(true)}
              className="h-10 px-4 rounded-lg border hairline bg-white/[0.03] hover:bg-white/[0.06] text-slate-300 hover:text-slate-100 text-xs font-semibold transition-colors"
            >
              {t('landingExtra.cookiePersonalize')}
            </button>
            <button
              onClick={handleRejectAll}
              className="h-10 px-4 rounded-lg border hairline bg-white/[0.03] hover:bg-white/[0.06] text-slate-300 hover:text-slate-100 text-xs font-semibold transition-colors"
            >
              {t('landingExtra.cookieReject')}
            </button>
            <button
              onClick={handleAcceptAll}
              className="h-10 px-5 rounded-lg bg-[#FFB800] hover:bg-[#FFC933] text-[#0a0e27] text-xs font-bold transition-all hover:shadow-md hover:shadow-[#FFB800]/30"
            >
              {t('landingExtra.cookieAccept')}
            </button>
          </div>
        </div>
      )}

      {showCookieSettings && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#0a0e27] border hairline rounded-2xl max-w-lg w-full p-7 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#FFB800]" /> {t('landingExtra.cookieSettingsTitle')}
              </h3>
              <button onClick={() => { setShowCookieSettings(false); setShowCookieBanner(true); }} className="text-slate-500 hover:text-slate-200 transition-colors p-1">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {[
                { key: 'essential' as const, label: t('landingExtra.cookieEssentialLabel'), desc: t('landingExtra.cookieEssentialDesc'), always: true },
                { key: 'analytics' as const, label: t('landingExtra.cookieAnalyticsLabel'), desc: t('landingExtra.cookieAnalyticsDesc'), always: false },
                { key: 'marketing' as const, label: t('landingExtra.cookieMarketingLabel'), desc: t('landingExtra.cookieMarketingDesc'), always: false }
              ].map(({ key, label, desc, always }) => (
                <div key={key} className="flex items-start gap-3 p-4 rounded-xl border hairline bg-[#0f1535]/40">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-200">{label}</span>
                      {always && <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase tracking-wider">{t('landingExtra.cookieAlwaysActive')}</span>}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{desc}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                    <input
                      type="checkbox"
                      checked={cookiePrefs[key]}
                      disabled={always}
                      onChange={(e) => updateCookiePref(key, e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#0a0e27] border border-white/10 rounded-full peer peer-checked:bg-[#FFB800] peer-checked:border-[#FFB800] peer-disabled:opacity-50 peer-disabled:cursor-not-allowed after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
                  </label>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 justify-end pt-2">
              <button onClick={handleRejectAll} className="h-10 px-4 rounded-lg border hairline bg-white/[0.03] hover:bg-white/[0.06] text-slate-300 text-xs font-semibold transition-colors">
                {t('landingExtra.cookieRejectAll')}
              </button>
              <button onClick={() => saveConsent(cookiePrefs)} className="h-10 px-5 rounded-lg bg-[#FFB800] hover:bg-[#FFC933] text-[#0a0e27] text-xs font-bold transition-all">
                {t('landingExtra.cookieSave')}
              </button>
            </div>

            {cookiePrefs.timestamp && (
              <p className="text-[10px] text-slate-600 text-center font-mono">
                {t('landingExtra.cookieTimestamp', { date: new Date(cookiePrefs.timestamp).toLocaleString(t('landingExtra.localeCode')) })}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
