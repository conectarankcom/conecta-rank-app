import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getSupabaseClient } from '../utils/supabase';
import { trackEvent, captureError } from '../utils/monitoring';
import { Zap, Mail, Lock, User, Sparkles, ShieldCheck, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset';

interface AuthProps {
  onBack?: () => void;
  initialMode?: AuthMode;
  onResetSuccess?: () => void;
}

export default function Auth({ onBack, initialMode = 'signin', onResetSuccess }: AuthProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [awaitingVerification, setAwaitingVerification] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg('');
    setSuccessMsg('');
    if (next !== 'signup') setFullName('');
  };

  const handleSignIn = async () => {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  };

  const handleSignUp = async () => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } }
    });
    if (error) throw error;
    if (!data.session) setAwaitingVerification(true);
  };

  const handleForgotPassword = async () => {
    const supabase = getSupabaseClient();
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) throw error;
    setResetEmailSent(true);
  };

  const handleResetPassword = async () => {
    if (password !== confirmPassword) throw new Error(t('auth.errorPasswordMismatch'));
    if (password.length < 8) throw new Error(t('auth.errorPasswordLength'));
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    onResetSuccess?.();
  };

  const handleResendVerification = async () => {
    if (resendCooldown > 0) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
      if (error) throw error;
      setResendCooldown(60);
      setSuccessMsg(t('auth.resendSuccess'));
    } catch (err: any) {
      setErrorMsg(err.message || t('auth.resendError'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim() || (mode !== 'forgot' && !password.trim())) {
      setErrorMsg(t('auth.errorFillRequired'));
      return;
    }

    if (mode === 'signup' && !fullName.trim()) {
      setErrorMsg(t('auth.errorNameRequired'));
      return;
    }

    if (mode === 'signin' && password.length < 1) {
      setErrorMsg(t('auth.errorEnterPassword'));
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        await handleSignIn();
        trackEvent('user_signed_in', { method: 'password' });
      } else if (mode === 'signup') {
        await handleSignUp();
        trackEvent('user_signed_up', { method: 'password' });
      } else if (mode === 'forgot') {
        await handleForgotPassword();
        trackEvent('password_reset_requested');
      }
    } catch (err: any) {
      console.error('Erro na autenticação:', err);
      captureError(err, { context: 'auth_submit', mode });
      setErrorMsg(err.message || t('auth.errorGeneric'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!password || !confirmPassword) {
      setErrorMsg(t('auth.errorFillNewPassword'));
      return;
    }
    setLoading(true);
    try {
      await handleResetPassword();
      trackEvent('password_reset_completed');
    } catch (err: any) {
      captureError(err, { context: 'auth_reset_submit' });
      setErrorMsg(err.message || t('auth.errorResetPassword'));
    } finally {
      setLoading(false);
    }
  };

  const titles: Record<AuthMode, string> = {
    signin: t('auth.titleSignin'),
    signup: t('auth.titleSignup'),
    forgot: t('auth.titleForgot'),
    reset: t('auth.titleReset')
  };

  const subtitles: Record<AuthMode, string> = {
    signin: t('auth.subtitleSignin'),
    signup: t('auth.subtitleSignup'),
    forgot: t('auth.subtitleForgot'),
    reset: t('auth.subtitleReset')
  };

  const showFullForm = mode === 'signin' || mode === 'signup';
  const showForgotForm = mode === 'forgot';
  const showResetForm = mode === 'reset';

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden select-none">
      <div className="absolute top-1/4 left-1/4 h-[400px] w-[400px] bg-violet-600/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 h-[400px] w-[400px] bg-cyan-500/8 blur-[150px] rounded-full pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10 text-center space-y-3">
        <div className="inline-flex items-center gap-3.5 bg-slate-900/60 backdrop-blur border border-slate-800 px-5 py-3 rounded-2xl shadow-xl shadow-slate-950/40">
          <img
            src="/media__1780306494358.png"
            alt="Conecta Rank Logo"
            className="h-10 object-contain max-w-[180px] select-none"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              const fallback = document.getElementById('logo-fallback-auth');
              if (fallback) fallback.classList.remove('hidden');
            }}
          />
          <div id="logo-fallback-auth" className="hidden flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <Zap className="h-4.5 w-4.5 text-white animate-pulse" />
            </div>
            <div className="text-left">
              <h1 className="font-extrabold text-xl text-white leading-none font-sans tracking-tight">
                Conecta<span className="text-violet-400">Rank</span>
              </h1>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">GBP Geo-SEO Engine</span>
            </div>
          </div>
        </div>

        <h2 className="text-2xl font-extrabold text-white tracking-tight pt-4">
          {titles[mode]}
        </h2>
        <p className="text-slate-400 text-xs max-w-xs mx-auto">
          {subtitles[mode]}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800/80 shadow-2xl relative">

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2.5 animate-fadeIn">
              <span className="font-bold">{t('common.error')}:</span>
              <p className="leading-relaxed">{errorMsg}</p>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2.5 animate-fadeIn">
              <span className="font-bold">{t('common.success')}</span>
              <p className="leading-relaxed">{successMsg}</p>
            </div>
          )}

          {awaitingVerification && (
            <div className="mb-5 p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs space-y-2 animate-fadeIn">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <p className="font-bold">{t('auth.checkEmail')}</p>
              </div>
              <p className="leading-relaxed text-cyan-200/80">
                {t('auth.checkEmailBody', { email })} <strong className="text-cyan-100">{email}</strong>.
              </p>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resendCooldown > 0 || loading}
                className="text-cyan-300 hover:text-white font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {resendCooldown > 0
                  ? t('auth.resendCooldown', { seconds: resendCooldown })
                  : t('auth.resendNoReceive')}
              </button>
            </div>
          )}

          {resetEmailSent && (
            <div className="mb-5 p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs space-y-2 animate-fadeIn">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                <p className="font-bold">{t('auth.emailSentTitle')}</p>
              </div>
              <p className="leading-relaxed text-cyan-200/80">
                {t('auth.emailSentBody', { email })}
              </p>
            </div>
          )}

          {showFullForm && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('auth.fullName')}</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-slate-600" />
                    <input
                      type="text"
                      required
                      placeholder={t('auth.fullNamePlaceholder')}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('auth.email')}</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-600" />
                  <input
                    type="email"
                    required
                    placeholder={t('auth.emailPlaceholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('auth.password')}</label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[10px] font-bold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
                    >
                      {t('auth.forgotPassword')}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-600" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 mt-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 border border-violet-500 text-white font-extrabold text-xs transition-all duration-300 hover:shadow-lg hover:shadow-violet-600/20 active:scale-98 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {mode === 'signup' ? t('auth.signupLoading') : t('auth.signinLoading')}
                  </>
                ) : (
                  <>
                    {mode === 'signup' ? <Sparkles className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                    {mode === 'signup' ? t('auth.signupCta') : t('auth.signinCta')}
                  </>
                )}
              </button>
            </form>
          )}

          {showForgotForm && !resetEmailSent && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('auth.recoveryEmail')}</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-600" />
                  <input
                    type="email"
                    required
                    placeholder={t('auth.emailPlaceholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 mt-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 border border-violet-500 text-white font-extrabold text-xs transition-all duration-300 hover:shadow-lg hover:shadow-violet-600/20 active:scale-98 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {t('common.loading')}
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" />
                    {t('auth.sendResetLink')}
                  </>
                )}
              </button>
            </form>
          )}

          {showResetForm && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('auth.newPassword')}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-600" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder={t('auth.passwordMinPlaceholder')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('auth.confirmNewPassword')}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-600" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder={t('auth.repeatPassword')}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 mt-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 border border-violet-500 text-white font-extrabold text-xs transition-all duration-300 hover:shadow-lg hover:shadow-violet-600/20 active:scale-98 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {t('common.loading')}
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    {t('auth.saveNewPassword')}
                  </>
                )}
              </button>
            </form>
          )}

          <div className="mt-6 text-center text-xs space-y-3.5">
            {mode === 'signin' && (
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="text-slate-400 hover:text-white font-medium transition-colors cursor-pointer block w-full text-center"
              >
                {t('auth.noAccountCta')}
              </button>
            )}

            {mode === 'signup' && (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-slate-400 hover:text-white font-medium transition-colors cursor-pointer block w-full text-center"
              >
                {t('auth.hasAccountCta')}
              </button>
            )}

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setResetEmailSent(false);
                  switchMode('signin');
                }}
                className="text-slate-400 hover:text-white font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 w-full"
              >
                <ArrowLeft className="h-3 w-3" /> {t('auth.backToLogin')}
              </button>
            )}

            {onBack && mode !== 'forgot' && (
              <button
                type="button"
                onClick={onBack}
                className="text-violet-400 hover:text-violet-300 font-bold transition-colors cursor-pointer block w-full text-center pt-2.5 border-t border-slate-900"
              >
                {t('auth.backToHome')}
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
