import React, { useState, useEffect, useRef } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { notificationService } from '../../services/api';
import { queryClient } from '../../lib/queryClient';
import { queryKeys } from '../../lib/queryKeys';

export function NotificationBell({ align = 'right' }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const {
    data = { items: [], unreadCount: 0 },
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: queryKeys.notifications.list(),
    queryFn: async () => {
      const res = await notificationService.list({ limit: 15 });
      const payload = res?.data || res;
      const list = Array.isArray(payload?.notifications) ? payload.notifications : [];
      const unreadCount =
        typeof payload?.unreadCount === 'number'
          ? payload.unreadCount
          : list.filter((n) => !n.isRead).length;
      return { items: list, unreadCount };
    },
    staleTime: 30 * 1000,
    retry: false,
  });

  const { items, unreadCount } = data;

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) refetch();
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      queryClient.setQueryData(queryKeys.notifications.list(), (prev) => {
        const prevItems = prev?.items || [];
        return {
          items: prevItems.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
          unreadCount: Math.max(0, (prev?.unreadCount || 0) - 1),
        };
      });
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      queryClient.setQueryData(queryKeys.notifications.list(), (prev) => ({
        items: (prev?.items || []).map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
    } catch {
      // ignore
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={open}
        aria-haspopup="menu"
        title="Notifications"
        className="relative w-9 h-9 flex items-center justify-center rounded-lg bg-surface-2 border border-line hover:border-line-strong text-ink-2 hover:text-ink transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded bg-brand text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className={`fixed sm:absolute right-3 ${align === 'left' ? 'sm:left-0 sm:right-auto' : 'sm:right-0 sm:left-auto'} top-14 sm:top-11 w-[calc(100vw-24px)] sm:w-80 rounded-xl bg-surface border border-line-strong shadow-[var(--shadow-elevated)] overflow-hidden z-50`}>
          <div className="px-4 py-3 border-b border-line flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs text-ink-2 hover:text-ink flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5 text-brand" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-line">
            {loading && items.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted">Loading...</div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted">
                No notifications yet.
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => !n.isRead && handleMarkRead(n._id)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    n.isRead ? 'opacity-60 hover:bg-surface-2/60' : 'bg-surface-2/50 hover:bg-surface-2'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-ink leading-snug">
                      {n.title || 'Update'}
                    </p>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-brand shrink-0 mt-1" />
                    )}
                  </div>
                  {n.message && (
                    <p className="text-xs text-ink-2 mt-0.5 leading-relaxed">
                      {n.message}
                    </p>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
