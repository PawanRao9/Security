import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatLocalizedDate } from '@safetrue/localization';

export function NotificationBell({
  notifications = [],
  dark = false,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
  viewAllPath,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { t, i18n } = useTranslation(['common', 'portal']);

  useEffect(() => {
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-label={t('common:notifications.title')}
        className={`relative p-2 rounded-xl transition-colors cursor-pointer ${
          dark ? 'text-slate-200 hover:bg-white/10' : 'text-[#071C42] hover:bg-slate-100'
        }`}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#F5C928] text-[#071C42] text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-84 max-w-[92vw] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden z-50">
          <div className="px-4 py-3 bg-[#071C42] text-white flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">
              {t('common:notifications.title')} ({unreadCount})
            </span>
            {unreadCount > 0 && onMarkAllRead && (
              <button
                type="button"
                onClick={() => onMarkAllRead()}
                className="inline-flex items-center gap-1 text-[11px] text-[#F5C928] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {t('portal:notifications.markAllRead')}
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 text-center">{t('common:notifications.empty')}</p>
            ) : (
              notifications.slice(0, 8).map((item, idx) => (
                <div
                  key={item._id || idx}
                  onClick={() => {
                    if (!item.isRead && item._id) onMarkRead?.(item._id);
                    if (onNavigate) {
                      setOpen(false);
                      onNavigate(item);
                    }
                  }}
                  className={`p-3.5 hover:bg-[#F7FAFF] transition-colors ${
                    onNavigate ? 'cursor-pointer' : ''
                  } ${!item.isRead ? 'bg-[#F7FAFF]/80' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#071C42]">{item.title}</p>
                    {!item.isRead && <span className="h-2 w-2 rounded-full bg-[#19A7A0] shrink-0 mt-1" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{item.message}</p>
                  {item.createdAt && (
                    <p className="text-[10px] text-slate-400 mt-1">
                      {formatLocalizedDate(item.createdAt, i18n.language)}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
          {viewAllPath && onNavigate && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate({ directPath: viewAllPath });
              }}
              className="w-full py-2.5 text-xs font-semibold text-[#123D78] bg-slate-50 hover:bg-slate-100 border-t border-slate-100 cursor-pointer"
            >
              {t('portal:nav.notifications')} →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
