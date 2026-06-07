import { useEffect, useMemo, useState } from 'react';
import {
  UserCheck,
  Users,
  TrendingUp,
  DollarSign,
  AlertCircle,
  ShieldAlert,
  Ban,
  CheckCircle2,
  Search,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Crown,
  Mail,
  Calendar,
  KeyRound,
  X,
  Loader2,
  Bell,
} from 'lucide-react';
import { storageService, Profile, AdminUserRow, AdminStats } from '../utils/storage';
import { dbListUsers, dbUpdateUser, dbGetAdminStats, dbSendTestNotification } from '../utils/supabase';
import { useToast } from './Toast';
import { trackEvent } from '../utils/monitoring';

interface AdminPanelProps {
  profile: Profile;
  onRefreshProfile: () => void;
}

type FilterKey = 'all' | 'pro' | 'free' | 'banned' | 'admins';

const PAGE_SIZE = 10;

export default function AdminPanel({ profile, onRefreshProfile }: AdminPanelProps) {
  const { addToast } = useToast();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [loadingList, setLoadingList] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const [banTarget, setBanTarget] = useState<AdminUserRow | null>(null);
  const [banReason, setBanReason] = useState('');
  const [creditsTarget, setCreditsTarget] = useState<AdminUserRow | null>(null);
  const [creditsValue, setCreditsValue] = useState<string>('');

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / PAGE_SIZE)), [total]);

  const loadStats = async () => {
    setLoadingStats(true);
    try {
      const data = await dbGetAdminStats();
      setStats(data);
    } catch (err: any) {
      console.error('[Admin] stats error:', err);
      addToast('error', `Erro ao carregar KPIs: ${err.message || err}`);
    } finally {
      setLoadingStats(false);
    }
  };

  const loadUsers = async () => {
    setLoadingList(true);
    try {
      const data = await dbListUsers({ page, pageSize: PAGE_SIZE, search, filter });
      setUsers(data.users);
      setTotal(data.total);
    } catch (err: any) {
      console.error('[Admin] list error:', err);
      addToast('error', `Erro ao listar utilizadores: ${err.message || err}`);
      setUsers([]);
      setTotal(0);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadStats();
    trackEvent('admin_panel_viewed', { actor_id: profile.id });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      loadUsers();
    }, 250);
    return () => clearTimeout(t);
  }, [search, filter]);

  useEffect(() => {
    loadUsers();
  }, [page]);

  const runAction = async (
    userId: string,
    payload: Parameters<typeof dbUpdateUser>[0],
    successMsg: string
  ) => {
    setPendingId(userId);
    try {
      await dbUpdateUser(payload);
      addToast('success', successMsg);
      trackEvent('admin_action', { action: payload.action, target: userId });
      if (userId === profile.id) {
        const local = storageService.getProfile();
        if (payload.action === 'set_credits' && typeof payload.credits === 'number') {
          local.credits = payload.credits;
        }
        storageService.saveProfile(local);
        onRefreshProfile();
      }
      await Promise.all([loadUsers(), loadStats()]);
    } catch (err: any) {
      console.error('[Admin] action error:', err);
      addToast('error', err.message || 'Erro desconhecido.');
    } finally {
      setPendingId(null);
    }
  };

  const handleTogglePro = (u: AdminUserRow) => {
    const next = !u.is_pro;
    runAction(
      u.id,
      { targetUserId: u.id, action: 'toggle_pro' },
      next ? `Plano PRO atribuído a ${u.email}.` : `Plano PRO removido de ${u.email}.`
    );
  };

  const handleToggleAdmin = (u: AdminUserRow) => {
    runAction(
      u.id,
      { targetUserId: u.id, action: 'toggle_admin' },
      u.is_admin ? `Privilégio admin removido de ${u.email}.` : `${u.email} agora é administrador.`
    );
  };

  const openBan = (u: AdminUserRow) => {
    setBanTarget(u);
    setBanReason('');
  };

  const confirmBan = async () => {
    if (!banTarget) return;
    if (!banReason.trim()) {
      addToast('error', 'Indica um motivo para o banimento.');
      return;
    }
    await runAction(
      banTarget.id,
      { targetUserId: banTarget.id, action: 'ban', reason: banReason.trim() },
      `${banTarget.email} foi banido.`
    );
    setBanTarget(null);
    setBanReason('');
  };

  const handleUnban = (u: AdminUserRow) => {
    runAction(u.id, { targetUserId: u.id, action: 'unban' }, `${u.email} foi reativado.`);
  };

  const openCredits = (u: AdminUserRow) => {
    setCreditsTarget(u);
    setCreditsValue(String(u.credits));
  };

  const confirmCredits = async () => {
    if (!creditsTarget) return;
    const n = parseInt(creditsValue, 10);
    if (!Number.isFinite(n) || n < 0) {
      addToast('error', 'Valor inválido.');
      return;
    }
    await runAction(
      creditsTarget.id,
      { targetUserId: creditsTarget.id, action: 'set_credits', credits: n },
      `Créditos de ${creditsTarget.email} atualizados para ${n}.`
    );
    setCreditsTarget(null);
  };

  const formatDate = (iso: string | null | undefined) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' });
    } catch {
      return '—';
    }
  };

  const formatUnix = (ts: number | null | undefined) => {
    if (!ts) return '—';
    try {
      return new Date(ts * 1000).toLocaleDateString('pt-PT', { dateStyle: 'short' });
    } catch {
      return '—';
    }
  };

  const kpiCards = [
    {
      label: 'MRR',
      value: stats ? `€ ${stats.mrrEur.toLocaleString('pt-PT', { minimumFractionDigits: 2 })}` : '—',
      sub: stats ? `ARR € ${stats.arrEur.toLocaleString('pt-PT', { maximumFractionDigits: 0 })}` : 'A carregar…',
      icon: DollarSign,
      color: 'from-emerald-500 to-teal-500',
    },
    {
      label: 'Utilizadores Totais',
      value: stats ? stats.totalUsers.toLocaleString('pt-PT') : '—',
      sub: stats ? `${stats.freeUsers} free · ${stats.totalPro} PRO` : 'A carregar…',
      icon: Users,
      color: 'from-violet-500 to-indigo-500',
    },
    {
      label: 'Subscrições Ativas',
      value: stats ? stats.activeSubs.toLocaleString('pt-PT') : '—',
      sub: stats
        ? `${stats.pastDueSubs} em atraso · ${stats.canceledSubs} canceladas`
        : 'A carregar…',
      icon: TrendingUp,
      color: 'from-cyan-500 to-blue-500',
    },
    {
      label: 'Taxa de Conversão',
      value: stats ? `${stats.conversionRate.toFixed(1)}%` : '—',
      sub: stats ? `${stats.totalBanned} banidos · ${stats.totalAdmins} admins` : 'A carregar…',
      icon: AlertCircle,
      color: 'from-rose-500 to-pink-500',
    },
  ];

  return (
    <div className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5 font-sans">
            <UserCheck className="h-6 w-6 text-violet-400" />
            Painel Administrativo
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Gestão de utilizadores, subscrições e auditoria. Acesso restrito a administradores.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={async () => {
              try {
                await dbSendTestNotification();
                addToast('success', 'Notificação de teste enviada para si próprio.');
              } catch (err: any) {
                addToast('error', err.message || 'Erro ao enviar notificação de teste.');
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold transition-all active:scale-95"
            title="Envia uma notificação de teste para o seu próprio user"
          >
            <Bell className="h-3.5 w-3.5" />
            Testar Notificação
          </button>
          <button
            onClick={() => {
              loadStats();
              loadUsers();
            }}
            disabled={loadingStats || loadingList}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingStats || loadingList ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiCards.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <div key={i} className="glass-panel p-6 rounded-2xl relative">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{kpi.label}</p>
                  <p className="text-2xl font-extrabold text-white tracking-tight pt-1 leading-none">
                    {kpi.value}
                  </p>
                </div>
                <div className={`p-3 rounded-xl bg-gradient-to-tr ${kpi.color} shadow-lg`}>
                  <Icon className="h-4 w-4 text-white" />
                </div>
              </div>
              <div className="flex items-center gap-1 mt-4 text-[10px] text-slate-500 font-medium">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="glass-panel p-6 rounded-2xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/60 pb-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-400" />
            Utilizadores ({total.toLocaleString('pt-PT')})
          </h3>

          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Pesquisar por email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500 w-full sm:w-64"
              />
            </div>
            <div className="flex gap-1 flex-wrap">
              {(
                [
                  { key: 'all', label: 'Todos' },
                  { key: 'pro', label: 'PRO' },
                  { key: 'free', label: 'Starter' },
                  { key: 'banned', label: 'Banidos' },
                  { key: 'admins', label: 'Admins' },
                ] as { key: FilterKey; label: string }[]
              ).map((f) => (
                <button
                  key={f.key}
                  onClick={() => {
                    setFilter(f.key);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider border transition-all ${
                    filter === f.key
                      ? 'bg-violet-600 text-white border-violet-500'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                <th className="pb-3 font-semibold">Utilizador</th>
                <th className="pb-3 font-semibold">Plano</th>
                <th className="pb-3 font-semibold">Créditos</th>
                <th className="pb-3 font-semibold">Subscrição</th>
                <th className="pb-3 font-semibold">Último Login</th>
                <th className="pb-3 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loadingList ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    <Loader2 className="inline h-4 w-4 animate-spin mr-2" />
                    A carregar utilizadores…
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Nenhum utilizador encontrado.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === profile.id;
                  const isPending = pendingId === u.id;
                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-slate-900/30 transition-all ${
                        u.is_banned ? 'bg-rose-950/20' : ''
                      }`}
                    >
                      <td className="py-3.5 pr-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Mail className="h-3 w-3 text-slate-500" />
                            <p className="font-bold text-slate-200">{u.email || '—'}</p>
                            {isSelf && (
                              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                                Tu
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <Calendar className="h-2.5 w-2.5" />
                            <span>Registo: {formatDate(u.created_at)}</span>
                            {u.is_admin && (
                              <span className="px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-300 border border-violet-500/20 font-bold">
                                ADMIN
                              </span>
                            )}
                            {u.is_banned && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400 border border-rose-500/25 font-bold">
                                BANIDO
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <button
                          onClick={() => handleTogglePro(u)}
                          disabled={isPending}
                          className={`px-2.5 py-1 rounded-md text-[9px] font-extrabold uppercase border transition-all ${
                            u.is_pro
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                          } disabled:opacity-50`}
                          title={isSelf ? 'Alterar o teu próprio plano' : 'Alternar plano PRO'}
                        >
                          {u.is_pro ? 'PRO ⚡' : 'Starter'}
                        </button>
                      </td>
                      <td className="py-3.5 pr-3 font-mono font-semibold">
                        {u.is_pro ? (
                          <span className="text-slate-400 italic">Ilimitado</span>
                        ) : (
                          <button
                            onClick={() => openCredits(u)}
                            disabled={isPending}
                            className="hover:text-violet-300 transition-colors disabled:opacity-50"
                            title="Editar créditos"
                          >
                            {u.credits}
                          </button>
                        )}
                      </td>
                      <td className="py-3.5 pr-3 text-slate-400">
                        {u.stripe_customer_id ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <Crown className="h-3 w-3 text-amber-400" />
                              <span className="font-semibold">
                                {u.stripe_subscription_status || 'desconhecido'}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Renova: {formatUnix(u.stripe_current_period_end)}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-600 text-[10px]">Sem Stripe</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-3 text-slate-400 text-[10px]">
                        {formatDate(u.last_login_at)}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="flex justify-end gap-1.5">
                          {u.is_banned ? (
                            <button
                              onClick={() => handleUnban(u)}
                              disabled={isPending}
                              className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 transition-all disabled:opacity-50"
                              title="Reativar"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() => openBan(u)}
                              disabled={isPending}
                              className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 transition-all disabled:opacity-50"
                              title="Banir"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => handleToggleAdmin(u)}
                            disabled={isPending || isSelf}
                            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-violet-300 hover:border-violet-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            title={isSelf ? 'Não podes alterar o teu próprio admin' : u.is_admin ? 'Remover admin' : 'Tornar admin'}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800/60 pt-4">
          <p className="text-[10px] text-slate-500">
            Página {page} de {totalPages} · {total} utilizadores no total
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loadingList}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30 transition-all"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loadingList}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30 transition-all"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="glass-panel p-5 rounded-2xl flex items-start gap-3 border border-violet-500/20">
        <ShieldAlert className="h-4 w-4 text-violet-400 flex-shrink-0 mt-0.5" />
        <div className="text-[11px] text-slate-400 leading-relaxed">
          <strong className="text-slate-200">Auditoria:</strong> todas as ações administrativas são registadas na tabela{' '}
          <code className="text-violet-300">audit_log</code> com identificação do administrador, motivo e timestamp.
          Os banimentos impedem novos inícios de sessão. A reversão é sempre possível via &quot;Reativar&quot;.
        </div>
      </div>

      {banTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setBanTarget(null)}
        >
          <div
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4 border border-rose-500/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Ban className="h-4 w-4 text-rose-400" />
                Banir utilizador
              </h3>
              <button
                onClick={() => setBanTarget(null)}
                className="text-slate-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Vais banir <strong className="text-slate-200">{banTarget.email}</strong>. Esta ação impede novos inícios
              de sessão. O motivo é obrigatório e fica registado em <code>audit_log</code>.
            </p>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Motivo
              </label>
              <textarea
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                placeholder="Ex.: spam, abuso, violação dos termos…"
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-rose-500"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setBanTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                onClick={confirmBan}
                disabled={pendingId === banTarget.id}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-50"
              >
                {pendingId === banTarget.id ? 'A banir…' : 'Confirmar Banimento'}
              </button>
            </div>
          </div>
        </div>
      )}

      {creditsTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCreditsTarget(null)}
        >
          <div
            className="glass-panel rounded-2xl p-6 max-w-md w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-400" />
                Ajustar créditos
              </h3>
              <button
                onClick={() => setCreditsTarget(null)}
                className="text-slate-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Define manualmente os créditos de <strong className="text-slate-200">{creditsTarget.email}</strong>.
            </p>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Créditos (0-100000)
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                value={creditsValue}
                onChange={(e) => setCreditsValue(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-violet-500 font-mono"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setCreditsTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                onClick={confirmCredits}
                disabled={pendingId === creditsTarget.id}
                className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold disabled:opacity-50"
              >
                {pendingId === creditsTarget.id ? 'A guardar…' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
