import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type ConfirmVariant = 'danger' | 'primary' | 'warning';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const VARIANT_STYLES: Record<ConfirmVariant, { icon: string; button: string }> = {
  danger: {
    icon: 'text-rose-400',
    button: 'bg-rose-600 hover:bg-rose-500 text-white',
  },
  primary: {
    icon: 'text-violet-400',
    button: 'bg-violet-600 hover:bg-violet-500 text-white',
  },
  warning: {
    icon: 'text-amber-400',
    button: 'bg-amber-600 hover:bg-amber-500 text-white',
  },
};

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  if (!open) return null;
  const styles = VARIANT_STYLES[variant];
  const finalConfirmLabel = confirmLabel ?? t('common.confirm');
  const finalCancelLabel = cancelLabel ?? t('common.cancel');

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="glass-panel p-6 rounded-2xl max-w-md w-full border border-slate-800/80 shadow-2xl">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className={`h-5 w-5 ${styles.icon}`} />
          <h3 className="text-base font-bold text-white">{title}</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed mb-5">{message}</p>
        <div className="flex justify-end gap-3 text-xs font-bold">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 disabled:opacity-50 cursor-pointer"
          >
            {finalCancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer ${styles.button}`}
          >
            {isLoading ? t('common.processing') : finalConfirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
