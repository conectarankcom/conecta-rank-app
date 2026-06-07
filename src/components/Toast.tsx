import { useState, useCallback, createContext, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextType {
  toasts: Toast[];
  addToast: (type: ToastType, message: string) => void;
  removeToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

const ICONS = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

let toastId = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<Toast[]>([]);

  const COLORS: Record<ToastType, { border: string; bg: string; icon: string; title: string }> = {
    success: { border: 'border-emerald-500/30', bg: 'bg-emerald-500/10', icon: 'text-emerald-400', title: t('toast.success') },
    error: { border: 'border-rose-500/30', bg: 'bg-rose-500/10', icon: 'text-rose-400', title: t('toast.error') },
    warning: { border: 'border-amber-500/30', bg: 'bg-amber-500/10', icon: 'text-amber-400', title: t('toast.warning') },
    info: { border: 'border-cyan-500/30', bg: 'bg-cyan-500/10', icon: 'text-cyan-400', title: t('toast.info') },
  };

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        {toasts.map(toast => {
          const Icon = ICONS[toast.type];
          const colors = COLORS[toast.type];
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto animate-fadeIn ${colors.bg} border ${colors.border} backdrop-blur-md rounded-2xl p-4 flex items-start gap-3 shadow-2xl`}
            >
              <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${colors.icon}`} />
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-bold ${colors.icon} uppercase tracking-wider`}>{colors.title}</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.message}</p>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-slate-500 hover:text-slate-300 bg-transparent border-0 cursor-pointer p-0.5 shrink-0"
                aria-label={t('common.close')}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
