import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CalendarPlus, CreditCard, FileText, LifeBuoy, ShieldCheck } from 'lucide-react';
import { Button, Card, EmptyState } from '@safetrue/ui';
import { formatCurrencyINR, formatLocalizedDate } from '@safetrue/localization';
import { portalApi } from '../../services/portalApi.js';
import { useAuthStore } from '../../stores/useAuthStore.js';

export function CustomerDashboardPage() {
  const { t, i18n } = useTranslation('portal');
  const user = useAuthStore((s) => s.user);

  const { data: bookings = [] } = useQuery({ queryKey: ['my-bookings'], queryFn: () => portalApi.getMyBookings() });
  const { data: quotations = [] } = useQuery({ queryKey: ['my-quotations'], queryFn: portalApi.getMyQuotations });
  const { data: payments = [] } = useQuery({ queryKey: ['my-payments'], queryFn: portalApi.getMyPayments });
  const { data: invoices = [] } = useQuery({ queryKey: ['my-invoices'], queryFn: portalApi.getMyInvoices });
  const { data: notifications = [] } = useQuery({ queryKey: ['my-notifications'], queryFn: portalApi.getMyNotifications });

  const activeBookings = bookings.filter((b) =>
    ['PENDING', 'UNDER_REVIEW', 'QUOTE_SENT', 'AWAITING_PAYMENT', 'CONFIRMED', 'ASSIGNED', 'IN_PROGRESS'].includes(
      b.status
    )
  );
  const pendingQuotes = quotations.filter((q) => q.status === 'SENT');

  return (
    <div className="space-y-6">
      <Card className="p-6 bg-gradient-to-r from-[#071C42] to-[#123D78] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold">
            {t('welcome', { name: user?.fullName || 'Customer' })}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 mt-1">{t('subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/portal/book">
            <Button variant="accent" size="sm">
              <CalendarPlus className="h-4 w-4" />
              {t('dashboard.quickBooking')}
            </Button>
          </Link>
          <Link to="/portal/support">
            <Button variant="outline" size="sm" className="bg-white/10 text-white border-white/25">
              <LifeBuoy className="h-4 w-4" />
              {t('dashboard.supportAccess')}
            </Button>
          </Link>
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500 font-semibold">{t('dashboard.activeBookings')}</p>
          <p className="font-display text-2xl font-extrabold text-[#071C42] mt-1">{activeBookings.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 font-semibold">{t('dashboard.pendingQuotes')}</p>
          <p className="font-display text-2xl font-extrabold text-[#123D78] mt-1">{pendingQuotes.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 font-semibold">{t('dashboard.recentPayments')}</p>
          <p className="font-display text-2xl font-extrabold text-[#19A7A0] mt-1">{payments.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 font-semibold">{t('dashboard.outstandingInvoices')}</p>
          <p className="font-display text-2xl font-extrabold text-[#071C42] mt-1">{invoices.length}</p>
        </Card>
      </div>

      {/* Active Bookings & Pending Quotations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-[#071C42] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#19A7A0]" />
              {t('dashboard.activeBookings')}
            </h2>
            <Link to="/portal/bookings" className="text-xs font-semibold text-[#123D78] hover:underline">
              View All
            </Link>
          </div>
          {activeBookings.length === 0 ? (
            <EmptyState title="No active bookings" description="Create a new service booking to get started." />
          ) : (
            <div className="space-y-3">
              {activeBookings.slice(0, 4).map((b) => (
                <Link
                  key={b._id}
                  to={`/portal/bookings/${b._id}`}
                  className="block p-3.5 rounded-xl border border-slate-200 hover:border-[#19A7A0] bg-[#F7FAFF]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#071C42]">{b.referenceCode}</span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#071C42] text-[#F5C928]">
                      {b.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{b.serviceSlug} • {b.location}</p>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-[#071C42] flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#F5C928]" />
              {t('dashboard.pendingQuotes')}
            </h2>
          </div>
          {pendingQuotes.length === 0 ? (
            <EmptyState title="No pending quotations" description="Quotations sent by SAFETRUE will appear here." />
          ) : (
            <div className="space-y-3">
              {pendingQuotes.map((q) => (
                <Link
                  key={q._id}
                  to={`/portal/bookings/${q.bookingId}`}
                  className="block p-3.5 rounded-xl border border-slate-200 hover:border-[#123D78] bg-[#F7FAFF]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#071C42]">{q.quotationNumber}</span>
                    <span className="text-sm font-extrabold text-[#123D78]">
                      {formatCurrencyINR(q.totalAmount, i18n.language)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {t('quotation.validUntil')}: {formatLocalizedDate(q.validUntil, i18n.language)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Payments & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-[#071C42] flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-[#19A7A0]" />
              {t('dashboard.recentPayments')}
            </h2>
            <Link to="/portal/payments" className="text-xs font-semibold text-[#123D78] hover:underline">
              View All
            </Link>
          </div>
          {payments.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {payments.slice(0, 4).map((p) => (
                <div key={p._id} className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-50">
                  <div>
                    <p className="font-bold text-[#071C42]">{p.transactionRef}</p>
                    <p className="text-slate-500">{p.status}</p>
                  </div>
                  <span className="font-bold text-[#123D78]">{formatCurrencyINR(p.amount, i18n.language)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-[#071C42]">{t('nav.notifications')}</h2>
            <Link to="/portal/notifications" className="text-xs font-semibold text-[#123D78] hover:underline">
              View All
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No notifications yet.</p>
          ) : (
            <div className="space-y-2.5">
              {notifications.slice(0, 4).map((n) => (
                <div key={n._id} className="p-3 rounded-xl bg-[#F7FAFF] border border-slate-100">
                  <p className="text-xs font-semibold text-[#071C42]">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
