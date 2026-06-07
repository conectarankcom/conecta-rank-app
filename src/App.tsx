import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import Sidebar from './components/Sidebar';
import { TabSkeleton } from './components/Skeletons';
import { Menu, Zap, ShieldAlert } from 'lucide-react';
import { storageService, Profile, Location, Post, Review, MetadataTemplate, AppSettings } from './utils/storage';
import {
  dbGetProfile,
  dbGetLocations,
  dbGetPosts,
  dbGetReviews,
  dbGetTemplates,
  dbSaveProfile,
  dbPublishScheduledPosts,
  getSupabaseClient
} from './utils/supabase';
import { useToast } from './components/Toast';
import { identifyUser, resetUser, trackEvent, captureError } from './utils/monitoring';
import { getCurrentLanguage } from './i18n';

const Dashboard = lazy(() => import('./components/Dashboard'));
const GeoSeoEditor = lazy(() => import('./components/GeoSeoEditor'));
const PostGenerator = lazy(() => import('./components/PostGenerator'));
const ReviewsReply = lazy(() => import('./components/ReviewsReply'));
const DirectoryScanner = lazy(() => import('./components/DirectoryScanner'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const Settings = lazy(() => import('./components/Settings'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));
const Auth = lazy(() => import('./components/Auth'));
const PricingModal = lazy(() => import('./components/PricingModal'));
  const LandingPage = lazy(() => import('./components/LandingPage'));
  const Onboarding = lazy(() => import('./components/Onboarding'));

export default function App() {
  const { addToast } = useToast();
  // Inicialização de estados
  const activeUserIdRef = useRef<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [profile, setProfile] = useState<Profile>({ id: '', email: '', fullName: '', credits: 0, isPro: false });
  const [locations, setLocations] = useState<Location[]>([]);
  const [activeLocation, setActiveLocation] = useState<Location | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [templates, setTemplates] = useState<MetadataTemplate[]>([]);
  const [settings, setSettings] = useState<AppSettings>({});
  const [session, setSession] = useState<any>(null);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [publicView, setPublicView] = useState<'landing' | 'auth' | 'privacy' | 'terms'>('landing');
  const [onboardingResetSignal, setOnboardingResetSignal] = useState(0);

  useEffect(() => {
    document.documentElement.lang = getCurrentLanguage();
  }, []);

  // Lógica de Carregamento
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'degraded' | 'offline'>('online');

  // Busca assíncrona completa conectando com o Supabase
  const loadData = async (targetLoc?: Location | null, currentUserId?: string) => {
    setIsLoading(true);
    
    // Carrega as configurações locais primeiro
    const setts = storageService.getSettings();
    setSettings(setts);

    const uid = currentUserId || session?.user?.id;
    if (!uid) {
      setIsLoading(false);
      return;
    }
    
    activeUserIdRef.current = uid;

    try {
      setConnectionStatus('online');

      // 1. Busca perfil e configurações globais no Supabase de forma resiliente
      try {
        const prof = await dbGetProfile(uid);
        setProfile(prof);
      } catch (profErr) {
        setConnectionStatus('degraded');
        console.error("Erro ao buscar perfil, usando padrão local:", profErr);
        // Garante que temos um perfil básico para não quebrar a UI
        const localProf = storageService.getProfile();
        const fallbackProf = {
          ...localProf,
          id: uid,
          email: session?.user?.email || localProf.email,
          fullName: session?.user?.user_metadata?.full_name || localProf.fullName
        };
        setProfile(fallbackProf);
        
        // Tenta salvar o perfil no Supabase para sincronização futura
        try {
          await dbSaveProfile(fallbackProf);
        } catch (saveErr) {
          console.warn("Não foi possível salvar o perfil de fallback no Supabase:", saveErr);
        }
      }

      // 2. Busca as localidades cadastradas do usuário atual
      const locs = await dbGetLocations(uid);
      setLocations(locs);

      // Determina qual localidade carregar
      let selectedLoc = targetLoc !== undefined ? targetLoc : activeLocation;
      
      if (locs.length > 0) {
        if (!selectedLoc || !locs.find(l => l.id === selectedLoc!.id)) {
          selectedLoc = locs[0];
        }
      } else {
        selectedLoc = null;
      }
      
      setActiveLocation(selectedLoc);

      // 3. Se houver localidade ativa, faz a sincronização das postagens e reviews correspondentes
      if (selectedLoc) {
        const psts = await dbGetPosts(selectedLoc.id);
        setPosts(psts);

        const revs = await dbGetReviews(selectedLoc.id);
        setReviews(revs);
      } else {
        setPosts([]);
        setReviews([]);
      }

      // 4. Busca templates de metadados do usuário atual
      const localTpls = storageService.getTemplates();
      try {
        const remoteTpls = await dbGetTemplates(uid);
        const merged = [...localTpls];
        for (const rt of remoteTpls) {
          const existing = merged.find(m => m.id === rt.id);
          if (existing) {
            if (!existing.metadataJson && rt.metadataJson) {
              Object.assign(existing, rt);
            }
          } else {
            merged.push(rt);
          }
        }
        setTemplates(merged);
      } catch {
        setTemplates(localTpls);
      }

    } catch (err) {
      setConnectionStatus('offline');
      console.error("Erro na busca de dados com Supabase:", err);
      captureError(err, { context: 'load_data', userId: uid });
    } finally {
      setIsLoading(false);
    }
  };

  // Carrega ao montar e assina o estado de autenticação
  useEffect(() => {
    let authSubscription: any = null;
    
    try {
      const supabase = getSupabaseClient();
      
      supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
        setSession(currentSession);
        if (currentSession) {
          loadData(activeLocation, currentSession.user.id);
        } else {
          setIsLoading(false);
        }
      }).catch((err) => {
        console.error("Erro ao obter sessão do Supabase:", err);
        captureError(err, { context: 'auth_get_session' });
        setIsLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecovery(true);
          return;
        }
        setSession(currentSession);
        if (currentSession) {
          if (activeUserIdRef.current !== currentSession.user.id) {
            identifyUser({
              id: currentSession.user.id,
              email: currentSession.user.email,
              fullName: (currentSession.user.user_metadata as any)?.full_name
            });
            trackEvent('user_logged_in', { method: 'supabase_auth' });
            loadData(activeLocation, currentSession.user.id);
          }
        } else {
          resetUser();
          setProfile({ id: '', email: '', fullName: '', credits: 0, isPro: false });
          setLocations([]);
          setActiveLocation(null);
          setPosts([]);
          setReviews([]);
          setTemplates([]);
          activeUserIdRef.current = null;
          setIsLoading(false);
        }
      });
      
      authSubscription = subscription;
    } catch (err) {
      console.warn("Supabase não está configurado ainda ou falhou na inicialização:", err);
      const localTpls = storageService.getTemplates();
      if (localTpls.length > 0) setTemplates(localTpls);
      setIsLoading(false);
    }

    return () => {
      if (authSubscription) {
        authSubscription.unsubscribe();
      }
    };
  }, []);

  // Handler de retorno do Stripe Checkout
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutResult = params.get('checkout');
    const portalResult = params.get('portal');

    if (checkoutResult === 'success') {
      trackEvent('checkout_completed');
      addToast('success', 'Pagamento confirmado! O seu plano PRO já está ativo.');
      const uid = session?.user?.id;
      if (uid) {
        dbGetProfile(uid).then(prof => setProfile(prof));
      }
    } else if (checkoutResult === 'cancelled') {
      trackEvent('checkout_cancelled');
      addToast('info', 'Pagamento cancelado. Pode reassinar quando quiser.');
    }

    if (portalResult === 'return') {
      addToast('info', 'Voltou do portal de faturação. A sincronizar dados da subscrição...');
      const uid = session?.user?.id;
      if (uid) {
        dbGetProfile(uid).then(prof => setProfile(prof));
      }
    }

    if (checkoutResult || portalResult) {
      const url = new URL(window.location.href);
      url.searchParams.delete('checkout');
      url.searchParams.delete('portal');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  // Sprint 4: Publicação automática de posts agendados
  // Dispara ao autenticar e a cada 5 min enquanto a app está aberta.
  // Substitui um cron server-side (não requer Supabase Pro / pg_cron).
  useEffect(() => {
    if (!session?.user?.id) return;

    let cancelled = false;
    const lastScanKey = `conecta-rank:auto-publish:${session.user.id}`;

    const runAutoPublish = async () => {
      if (cancelled) return;
      try {
        const lastScan = sessionStorage.getItem(lastScanKey);
        if (lastScan && Date.now() - Number(lastScan) < 30_000) {
          return;
        }
        const result = await dbPublishScheduledPosts();
        sessionStorage.setItem(lastScanKey, String(Date.now()));
        if (cancelled) return;
        if (result.count > 0) {
          trackEvent('scheduled_posts_auto_published', { count: result.count });
          addToast(
            'success',
            result.count === 1
              ? '1 post agendado foi publicado automaticamente.'
              : `${result.count} posts agendados foram publicados automaticamente.`
          );
          if (activeLocation) {
            dbGetPosts(activeLocation.id).then(setPosts).catch(() => {});
          }
        }
      } catch (err) {
        console.warn('[Auto Publish] Falha silenciosa:', err);
      }
    };

    const initialTimeout = setTimeout(runAutoPublish, 2_000);
    const interval = setInterval(runAutoPublish, 5 * 60 * 1000);

    return () => {
      cancelled = true;
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [session?.user?.id]);

  // Handlers para recargas reativas disparadas pelos componentes
  const handleRefreshProfile = async () => {
    const uid = session?.user?.id;
    if (uid) {
      const prof = await dbGetProfile(uid);
      setProfile(prof);
    }
  };

  const handleRefreshLocations = async () => {
    const uid = session?.user?.id;
    if (uid) {
      const locs = await dbGetLocations(uid);
      setLocations(locs);
      if (locs.length > 0 && !activeLocation) {
        await loadData(locs[0], uid);
      }
    }
  };

  const handleRefreshPosts = async () => {
    if (activeLocation) {
      const psts = await dbGetPosts(activeLocation.id);
      setPosts(psts);
    }
    await handleRefreshProfile();
  };

  const handleRefreshReviews = async () => {
    if (activeLocation) {
      const revs = await dbGetReviews(activeLocation.id);
      setReviews(revs);
    }
    await handleRefreshProfile();
  };

  const handleRefreshTemplates = async () => {
    const localTpls = storageService.getTemplates();
    const uid = session?.user?.id;
    if (uid) {
      try {
        const remoteTpls = await dbGetTemplates(uid);
        const merged = [...localTpls];
        for (const rt of remoteTpls) {
          const existing = merged.find(m => m.id === rt.id);
          if (existing) {
            if (!existing.metadataJson && rt.metadataJson) {
              Object.assign(existing, rt);
            }
          } else {
            merged.push(rt);
          }
        }
        setTemplates(merged);
        return;
      } catch {}
    }
    setTemplates(localTpls);
  };

  const handleRefreshSettings = () => {
    setSettings(storageService.getSettings());
    const uid = session?.user?.id;
    if (uid) {
      loadData(activeLocation, uid); // Re-sincroniza o Supabase com as novas chaves
    } else {
      loadData(activeLocation);
    }
  };

  // Fazer logout no Supabase
  const handleLogout = async () => {
    try {
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error("Erro ao fazer logout:", err);
      setSession(null);
    }
  };

  // Renderizador condicional de abas
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard
            locations={locations}
            activeLocation={activeLocation}
            setActiveLocation={async (loc) => {
              setActiveLocation(loc);
              await loadData(loc);
            }}
            onNavigateToTab={setActiveTab}
            posts={posts}
          />
        );
      case 'geoseo':
        return (
          <GeoSeoEditor 
            activeLocation={activeLocation} 
            templates={templates} 
            profile={profile}
            onRefreshTemplates={handleRefreshTemplates} 
            onUpdateActiveLocation={async (updatedLoc) => {
              setActiveLocation(updatedLoc);
              await loadData(updatedLoc, session?.user?.id);
            }}
          />
        );
      case 'posts':
        return (
          <PostGenerator 
            activeLocation={activeLocation} 
            posts={posts} 
            profile={profile}
            onNavigateToTab={setActiveTab}
            onRefreshPosts={handleRefreshPosts} 
          />
        );
      case 'reviews':
        return (
          <ReviewsReply 
            activeLocation={activeLocation} 
            reviews={reviews} 
            profile={profile}
            onNavigateToTab={setActiveTab}
            onRefreshReviews={handleRefreshReviews} 
          />
        );
      case 'scanner':
        return (
          <DirectoryScanner 
            activeLocation={activeLocation} 
            isPro={profile.isPro} 
            onUpgrade={() => setIsPricingOpen(true)} 
          />
        );
      case 'admin':
        if (!profile.isAdmin) {
          return (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div className="max-w-md space-y-3">
                <ShieldAlert className="h-10 w-10 text-rose-400 mx-auto" />
                <h3 className="text-lg font-bold text-white">Acesso restrito</h3>
                <p className="text-sm text-slate-400">
                  Esta área é exclusiva para administradores. Contacta o suporte se precisas de acesso.
                </p>
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className="mt-3 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold"
                >
                  Voltar ao Dashboard
                </button>
              </div>
            </div>
          );
        }
        return (
          <AdminPanel
            profile={profile}
            onRefreshProfile={handleRefreshProfile}
          />
        );
      case 'settings':
        return (
          <Settings
            settings={settings}
            locations={locations}
            profile={profile}
            onRefreshSettings={handleRefreshSettings}
            onRefreshLocations={handleRefreshLocations}
            onRefreshDatabase={() => session?.user?.id && loadData(activeLocation, session.user.id)}
            onResetOnboarding={() => setOnboardingResetSignal(s => s + 1)}
            onAccountDeleted={async () => {
              try {
                const supabase = getSupabaseClient();
                await supabase.auth.signOut();
              } catch (err) {
                console.error('Erro ao terminar sessão após eliminar conta:', err);
              }
              window.location.href = window.location.origin;
            }}
          />
        );
      case 'privacy':
        return <PrivacyPolicy />;
      case 'terms':
        return <TermsOfService />;
      default:
        return (
          <div className="flex-1 flex items-center justify-center text-slate-500">
            Aba em desenvolvimento.
          </div>
        );
    }
  };

  // Recuperação de senha: quando o utilizador clica no link de recuperação do email
  if (isPasswordRecovery) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center"><div className="h-8 w-8 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" /></div>}>
        <Auth
          initialMode="reset"
          onBack={() => setPublicView('landing')}
          onResetSuccess={async () => {
            setIsPasswordRecovery(false);
            try {
              const supabase = getSupabaseClient();
              await supabase.auth.signOut();
            } catch {}
          }}
        />
      </Suspense>
    );
  }

  // Se não houver utilizador logado, exibir a visualização pública correspondente
  if (!isLoading && !session) {
    if (publicView === 'auth') {
      return <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center"><div className="h-8 w-8 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" /></div>}><Auth onBack={() => setPublicView('landing')} /></Suspense>;
    }
    if (publicView === 'privacy' || publicView === 'terms') {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none overflow-y-auto">
          {/* Header Legal Simples */}
          <header className="sticky top-0 z-40 w-full border-b border-slate-900 bg-slate-950/70 backdrop-blur-md px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img 
                src="/media__1780306494358.png" 
                alt="Conecta Rank Logo" 
                className="h-10 object-contain max-w-[180px] select-none" 
              />
            </div>
            <button 
              onClick={() => setPublicView('landing')}
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-bold text-white transition-all cursor-pointer"
            >
              Voltar ao Início
            </button>
          </header>

          {/* Secção de Conteúdo Legal com Rolagem Natural da Página Inteira */}
          <div className="flex-1 max-w-4xl mx-auto w-full px-6 py-12">
            <Suspense fallback={<div className="flex justify-center py-20"><div className="h-8 w-8 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" /></div>}>
              {publicView === 'privacy' ? <PrivacyPolicy /> : <TermsOfService />}
            </Suspense>
          </div>

          {/* Rodapé Legal Simples */}
          <footer className="max-w-7xl mx-auto px-6 py-8 border-t border-slate-900 text-center text-xs text-slate-500 w-full">
            <span>Conecta Rank © 2026. Todos os direitos reservados. Lisboa, Portugal 🇵🇹</span>
          </footer>
        </div>
      );
    }
    return (
      <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center"><div className="h-8 w-8 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" /></div>}>
        <LandingPage 
          onStart={() => setPublicView('auth')} 
          onNavigateLegal={(page) => setPublicView(page)}
        />
      </Suspense>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      {/* Sidebar de Navegação */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        profile={profile} 
        onUpgrade={() => setIsPricingOpen(true)} 
        onLogout={handleLogout}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Backdrop overlay para mobile */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden animate-fadeIn"
        />
      )}

      {/* Container Principal */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Glow de ambientação no canto superior direito */}
        <div className="absolute top-0 right-0 h-96 w-96 bg-violet-600/5 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 h-96 w-96 bg-cyan-500/3 blur-[120px] rounded-full pointer-events-none" />
        
        {/* Mobile Header Bar (Visível apenas em telas menores) */}
        <div className="h-16 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md px-4 flex items-center justify-between md:hidden z-30 shrink-0 select-none">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 rounded-xl text-slate-300 hover:text-white bg-slate-800/80 border border-slate-700/50 hover:bg-slate-800 transition-all cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <Zap className="h-4.5 w-4.5 text-violet-400 animate-pulse" />
              <span className="font-extrabold text-sm text-white">Conecta<span className="text-violet-400">Rank</span></span>
            </div>
          </div>

          {activeLocation && (
            <span className="text-[10px] bg-violet-500/10 border border-violet-500/20 text-violet-400 font-bold px-2.5 py-1 rounded-full uppercase tracking-wider font-sans">
              🏢 {activeLocation.name.substring(0, 10)}...
            </span>
          )}
        </div>

        {/* Filtro Global por Localidade (Top Utility Bar - Desktop Only) */}
        {activeLocation && activeTab !== 'privacy' && activeTab !== 'terms' && (
          <div className="h-14 border-b border-slate-800 bg-slate-900/40 backdrop-blur-md px-6 hidden md:flex items-center justify-between z-20 shrink-0 select-none">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              {connectionStatus === 'online' && <><span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" /><span>Sincronizado com Supabase</span></>}
              {connectionStatus === 'degraded' && <><span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" /><span className="text-amber-400">Modo Offline Parcial</span></>}
              {connectionStatus === 'offline' && <><span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse" /><span className="text-rose-400">Sem Conexão ao Supabase</span></>}
            </div>
            
            {/* Seletor Global */}
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Localidade Global:</span>
              <select
                value={activeLocation.id}
                onChange={async (e) => {
                  const found = locations.find(loc => loc.id === e.target.value);
                  if (found) {
                    setActiveLocation(found);
                    await loadData(found);
                  }
                }}
                className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-bold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-violet-500 cursor-pointer shadow-lg"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    🏢 {loc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Renderiza a aba selecionada com Loading Overlay Interativo */}
        <div className="flex-1 flex flex-col overflow-hidden relative z-10">
          {isLoading ? (
            <TabSkeleton tab={activeTab} />
          ) : (
            <Suspense fallback={<TabSkeleton tab={activeTab} />}>
              {renderTabContent()}
            </Suspense>
          )}
        </div>
      </main>

      {/* Modal de Preços do Stripe */}
      {isPricingOpen && (
        <Suspense fallback={null}>
          <PricingModal 
            isOpen={isPricingOpen} 
            onClose={() => setIsPricingOpen(false)} 
            profile={profile} 
          />
        </Suspense>
      )}

      {/* Onboarding de 3 passos (apenas no primeiro login) */}
      {session?.user?.id && !isPasswordRecovery && (
        <Suspense fallback={null}>
          <Onboarding
            key={onboardingResetSignal}
            userId={session.user.id}
            hasLocations={locations.length > 0}
            onCreateLocation={() => setActiveTab('geoseo')}
            onGoToDashboard={() => setActiveTab('dashboard')}
          />
        </Suspense>
      )}
    </div>
  );
}
