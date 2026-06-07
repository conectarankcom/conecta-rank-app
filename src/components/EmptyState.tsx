import type { LucideIcon } from 'lucide-react';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: 'default' | 'inline';
}

export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction, variant = 'default' }: EmptyStateProps) {
  const containerClass = variant === 'inline'
    ? 'h-32 flex flex-col items-center justify-center gap-2 border border-slate-800/60 rounded-xl bg-slate-950/30 text-slate-500'
    : 'flex-1 p-8 flex flex-col items-center justify-center text-center';

  const iconClass = variant === 'inline'
    ? 'h-8 w-8 text-slate-600'
    : 'h-12 w-12 text-violet-400 mb-4';

  const titleClass = variant === 'inline'
    ? 'text-xs font-bold text-slate-400'
    : 'text-xl font-bold text-white mb-2';

  const descClass = variant === 'inline'
    ? 'text-[10px] text-slate-500 max-w-xs text-center'
    : 'text-slate-400 max-w-sm';

  return (
    <div className={containerClass}>
      <Icon className={iconClass} />
      <h3 className={titleClass}>{title}</h3>
      {description && <p className={descClass}>{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
