import React, { useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { io } from 'socket.io-client';
import {
  Bell,
  Briefcase,
  CalendarPlus,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Settings,
  Shield,
  Sliders,
  Star,
  User,
} from 'lucide-react';
import { useToastStore } from '@safetrue/ui';
import { useAuthStore } from '../stores/useAuthStore.js';
import { portalApi } from '../services/portalApi.js';

export function PortalLayout() {
  const { t } = useTranslation('portal');
  const { user, accessToken, refreshToken, clearSession } = useAuthStore();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    if (!accessToken) return undefined;
    const wsUrl = import.meta.env.VITE_NOTIFICATION_WS_URL || 'http://localhost:5005';
    const socket = io(wsUrl, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });
    socket.on('notification:new', (notif) => {
      qc.invalidateQueries({ queryKey: ['my-notifications'] });
      addToast({ variant: 'info', title: notif.title, message: notif.message });
    });
    return () => socket.disconnect();
  }, [accessToken, qc, addToast]);

  const handleLogout = async () => {
    try {
      await portalApi.logout(refreshToken);
    } catch {
      // Ignore network errors on logout
    }
    clearSession();
    navigate('/login');
  };

  const navItems = [
    { to: '/portal', label: t('nav.dashboard'), icon: LayoutDashboard, end: true },
    { to: '/portal/book', label: t('nav.bookService'), icon: CalendarPlus },
    { to: '/portal/bookings', label: t('nav.bookings'), icon: History },
    { to: '/portal/services', label: t('nav.services'), icon: Shield },
    { to: '/portal/request-quote', label: t('nav.requestQuote'), icon: Briefcase },
    { to: '/portal/payments', label: t('nav.payments'), icon: CreditCard },
    { to: '/portal/invoices', label: t('nav.invoices'), icon: FileText },
    { to: '/portal/notifications', label: t('nav.notifications'), icon: Bell },
    { to: '/portal/support', label: t('nav.support'), icon: LifeBuoy },
    { to: '/portal/reviews', label: t('nav.reviews'), icon: Star },
    { to: '/portal/profile', label: t('nav.profile'), icon: User },
    { to: '/portal/addresses', label: t('nav.addresses'), icon: MapPin },
    { to: '/portal/preferences', label: t('nav.preferences'), icon: Sliders },
    { to: '/portal/settings', label: t('nav.settings'), icon: Settings },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs sticky top-24">
            <div className="px-3 py-3 mb-3 rounded-xl bg-[#071C42] text-white">
              <p className="text-[11px] uppercase tracking-wider text-[#F5C928] font-semibold">
                {t('title')}
              </p>
              <p className="text-sm font-bold truncate mt-0.5">{user?.fullName || user?.email}</p>
              <p className="text-[11px] text-slate-300 truncate">{user?.role}</p>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#071C42] text-white'
                          : 'text-slate-700 hover:bg-[#F7FAFF] hover:text-[#071C42]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer mt-2"
              >
                <LogOut className="h-4 w-4" />
                <span>{t('nav.logout')}</span>
              </button>
            </nav>
          </div>
        </aside>

        <div className="lg:col-span-9 min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
