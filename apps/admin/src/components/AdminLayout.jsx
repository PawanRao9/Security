import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  Briefcase,
  CalendarClock,
  CreditCard,
  FileCheck2,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Button, NotificationBell } from '@safetrue/ui';
import { ROLE_PERMISSIONS } from '@safetrue/config/constants';
import { adminApi, useAdminAuthStore } from '../adminApi.js';

export function AdminLayout() {
  const { token, user, clearSession } = useAdminAuthStore();
  const { data: notifications = [] } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: () => adminApi.getNotifications(token),
  });

  const grants = ROLE_PERMISSIONS[String(user?.role || 'ADMIN').toUpperCase()] || [];
  const can = (perm) => grants.includes('*') || grants.includes(perm);

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, show: true },
    { to: '/customers', label: 'Customers', icon: Users, show: can('customers:manage') },
    { to: '/employees', label: 'Employees', icon: UserCheck, show: can('employees:read') },
    { to: '/scheduling', label: 'Duty & Shifts', icon: CalendarClock, show: can('shifts:manage') },
    { to: '/bookings', label: 'Bookings & Quotes', icon: FileCheck2, show: can('bookings:read_all') },
    { to: '/inquiries', label: 'Inquiries', icon: Inbox, show: can('bookings:read_all') },
    { to: '/user-submissions', label: 'User Submissions', icon: FileCheck2, show: can('bookings:read_all') },
    { to: '/payments', label: 'Payments & Refunds', icon: CreditCard, show: can('payments:read_all') },
    { to: '/analytics', label: 'BI Analytics', icon: BarChart3, show: can('analytics:read') },
    { to: '/services-cms', label: 'Services & CMS', icon: Layers, show: can('services:manage') || can('cms:manage') },
    { to: '/careers-support', label: 'Careers & Support', icon: Briefcase, show: can('careers:manage') || can('tickets:manage') },
    { to: '/system', label: 'Notifications & System', icon: Bell, show: can('notifications:send') || can('audit:read') },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen bg-[#F7FAFF] flex flex-col">
      <header className="bg-[#071C42] text-white px-6 py-3.5 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-[#F5C928]" />
          <div>
            <span className="font-display font-bold text-base">SAFETRUE Enterprise Admin</span>
            <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-[#123D78] text-[#F5C928]">
              {user?.role || 'ADMIN'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell notifications={notifications} dark />
          <Button variant="outline" size="sm" onClick={clearSession}>
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </div>
      </header>

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 xl:col-span-2">
          <nav className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1 sticky top-20 shadow-xs">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      isActive ? 'bg-[#071C42] text-white' : 'text-slate-700 hover:bg-[#F7FAFF]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <main className="lg:col-span-9 xl:col-span-10 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
