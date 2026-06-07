import { useState, useEffect, useRef } from 'react';
import { Bell, Check, X } from 'lucide-react';
import { dbListNotifications, dbMarkNotificationRead, dbMarkAllNotificationsRead, dbSendTestNotification } from '../utils/supabase';
import type { Notification, NotificationType } from '../utils/storage';
import { useToast } from './Toast';

const NOTIF_ICONS: Record<NotificationType, { emoji: string; color: string }> = {
  pro_granted: { emoji: '🎉', color: 'text-violet-400' },
  pro_revoked: { emoji: '⚠️', color: 'text-amber-400' },
  credits_changed: { emoji: '💎', color: 'text-cyan-400' },
  account_banned: { emoji: '🚫', color: 'text-red-400' },
  account_unbanned: { emoji: '✅', color: 'text-emerald-400' },
  admin_granted: { emoji: '🛡️', color: 'text-violet-400' },
  admin_revoked: { emoji: '🛡️', color: 'text-slate-400' },
  system: { emoji: 'ℹ️', color: 'text-blue-400' },
};

function formatRelative(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diffSec = Math.floor((now - then) / 1000);
  if (diffSec < 60) return 'agora mesmo';
  if (diffSec < 3600) return `há ${Math.floor(diffSec / 60)} min`;
  if (diffSec < 86400) return `há ${Math.floor(diffSec / 3600)} h`;
  if (diffSec < 604800) return `há ${Math.floor(diffSec / 86400)} d`;
  return new Date(iso).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' });
}

interface NotificationPanelProps {
  isAdmin?: boolean;
  onCountChange?: (unread: number) => void;
}

export function NotificationPanel({ isAdmin, onCountChange }: NotificationPanelProps) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { addToast } = useToast();

  const unreadCount = notifications.filter(n => !n.readAt).length;

  useEffect(() => {
    onCountChange?.(unreadCount);
  }, [unreadCount, onCountChange]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        panelRef.current && !panelRef.current.contains(e.target as Node) &&
        buttonRef.current && !buttonRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await dbListNotifications({ limit: 30 });
      setNotifications(data);
    } catch (err: any) {
      console.error('Erro ao carregar notificações:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadNotifications();
    }
  }, [open]);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30_000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await dbMarkNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, readAt: new Date().toISOString() } : n));
    } catch (err: any) {
      addToast('error', 'Erro ao marcar como lida.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await dbMarkAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
      addToast('success', 'Todas as notificações marcadas como lidas.');
    } catch (err: any) {
      addToast('error', 'Erro ao marcar todas como lidas.');
    }
  };

  const handleSendTest = async () => {
    setSendingTest(true);
    try {
      await dbSendTestNotification();
      addToast('success', 'Notificação de teste enviada.');
      await loadNotifications();
    } catch (err: any) {
      addToast('error', err.message || 'Erro ao enviar notificação de teste.');
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
        aria-label="Notificações"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          className="absolute left-full bottom-0 ml-3 w-96 max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 overflow-hidden"
          role="dialog"
          aria-label="Painel de notificações"
        >
          <div className="flex items-center justify-between p-4 border-b border-slate-800">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Bell className="h-4 w-4 text-violet-400" />
              Notificações
            </h3>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[11px] text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-800 transition-colors"
                  title="Marcar todas como lidas"
                >
                  <Check className="h-3.5 w-3.5 inline mr-1" />
                  Marcar todas
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-white transition-colors"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[60vh] overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">A carregar...</div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                <Bell className="h-8 w-8 mx-auto mb-2 text-slate-700" />
                Sem notificações.
              </div>
            ) : (
              <ul className="divide-y divide-slate-800">
                {notifications.map(notif => {
                  const iconInfo = NOTIF_ICONS[notif.type] || NOTIF_ICONS.system;
                  const isUnread = !notif.readAt;
                  return (
                    <li
                      key={notif.id}
                      className={`p-3 hover:bg-slate-800/50 transition-colors ${isUnread ? 'bg-violet-500/5' : ''}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className={`text-lg flex-shrink-0 ${iconInfo.color}`}>{iconInfo.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={`text-sm font-semibold ${isUnread ? 'text-white' : 'text-slate-300'}`}>
                              {notif.title}
                            </p>
                            {isUnread && (
                              <span className="flex-shrink-0 w-2 h-2 mt-1.5 rounded-full bg-violet-500" aria-label="Não lida" />
                            )}
                          </div>
                          {notif.body && (
                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{notif.body}</p>
                          )}
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-[10px] text-slate-500">{formatRelative(notif.createdAt)}</span>
                            {isUnread && (
                              <button
                                onClick={() => handleMarkRead(notif.id)}
                                className="text-[10px] text-violet-400 hover:text-violet-300 font-semibold"
                              >
                                Marcar como lida
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {isAdmin && (
            <div className="p-3 border-t border-slate-800 bg-slate-900/50">
              <button
                onClick={handleSendTest}
                disabled={sendingTest}
                className="w-full text-xs text-slate-400 hover:text-white py-2 rounded-lg border border-slate-800 hover:border-slate-700 hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sendingTest ? 'A enviar...' : '📬 Enviar notificação de teste (admin)'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
