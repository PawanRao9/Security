import React, { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { Button, Card, ErrorBoundary, ToastContainer, useToastStore } from '@safetrue/ui';
import { adminApi, useAdminAuthStore } from './adminApi.js';
import { AdminLayout } from './components/AdminLayout.jsx';
import { DashboardOverviewPage } from './pages/DashboardOverviewPage.jsx';
import { CustomersPage, EmployeesPage, SchedulingPage } from './pages/OperationsPages.jsx';
import {
  BiAnalyticsPage,
  BookingsAndQuotesPage,
  InquiriesPage,
  PaymentsAndInvoicesPage,
  UserSubmissionsPage,
} from './pages/CommercialPages.jsx';
import {
  CareersAndSupportPage,
  NotificationsAndSystemPage,
  ServicesAndCmsPage,
} from './pages/ManagementPages.jsx';

const queryClient = new QueryClient();
const STAFF_ROLES = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'FINANCE_MANAGER', 'SUPPORT_AGENT'];

function AdminLoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const setSession = useAdminAuthStore((s) => s.setSession);
  const addToast = useToastStore((s) => s.addToast);

  const loginMutation = useMutation({
    mutationFn: adminApi.login,
    onSuccess: (data) => {
      if (!STAFF_ROLES.includes(String(data.user?.role || '').toUpperCase())) {
        addToast({ variant: 'error', title: 'Access Denied', message: 'Staff/Admin role required.' });
        return;
      }
      setSession(data.token || data.accessToken, data.user);
      addToast({ variant: 'success', title: 'Signed In', message: 'Welcome to SAFETRUE Admin Portal.' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Login Failed', message: err.message }),
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#071C42] p-4">
      <Card className="max-w-md w-full p-8 space-y-6">
        <div className="text-center">
          <div className="h-12 w-12 rounded-2xl bg-[#071C42] text-[#F5C928] flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#071C42]">SAFETRUE Admin</h1>
          <p className="text-xs text-slate-500 mt-1">Sign in to manage operations, scheduling, analytics &amp; finances</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loginMutation.mutate({ email, password });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@safetrue.local"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <Button type="submit" variant="accent" className="w-full" loading={loginMutation.isPending}>
            Sign In
          </Button>
        </form>
      </Card>
    </div>
  );
}

function AppRoot() {
  const token = useAdminAuthStore((s) => s.token);
  const setSession = useAdminAuthStore((s) => s.setSession);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash || '';
    if (!hash.startsWith('#sso=')) return;
    try {
      const payload = JSON.parse(decodeURIComponent(hash.slice(5)));
      if (payload?.token && STAFF_ROLES.includes(String(payload.user?.role || '').toUpperCase())) {
        setSession(payload.token, payload.user);
      }
    } catch {
      // Ignore malformed SSO payload
    } finally {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [setSession]);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          {!token ? (
            <AdminLoginScreen />
          ) : (
            <Routes>
              <Route element={<AdminLayout />}>
                <Route path="/" element={<DashboardOverviewPage />} />
                <Route path="/customers" element={<CustomersPage />} />
                <Route path="/employees" element={<EmployeesPage />} />
                <Route path="/scheduling" element={<SchedulingPage />} />
                <Route path="/bookings" element={<BookingsAndQuotesPage />} />
                <Route path="/inquiries" element={<InquiriesPage />} />
                <Route path="/user-submissions" element={<UserSubmissionsPage />} />
                <Route path="/payments" element={<PaymentsAndInvoicesPage />} />
                <Route path="/analytics" element={<BiAnalyticsPage />} />
                <Route path="/services-cms" element={<ServicesAndCmsPage />} />
                <Route path="/careers-support" element={<CareersAndSupportPage />} />
                <Route path="/system" element={<NotificationsAndSystemPage />} />
              </Route>
            </Routes>
          )}
          <ToastContainer />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default AppRoot;
