import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCheck, Download } from 'lucide-react';
import { Button, Card, EmptyState, Modal, Table, useToastStore } from '@safetrue/ui';
import { formatCurrencyINR, formatLocalizedDate } from '@safetrue/localization';
import { portalApi } from '../../services/portalApi.js';

export function PaymentHistoryPage() {
  const { t, i18n } = useTranslation('portal');
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundReason, setRefundReason] = useState('');

  const { data: payments = [] } = useQuery({ queryKey: ['my-payments'], queryFn: portalApi.getMyPayments });

  const refundMutation = useMutation({
    mutationFn: () => portalApi.requestRefund({ paymentId: refundTarget._id, reason: refundReason }),
    onSuccess: () => {
      setRefundTarget(null);
      setRefundReason('');
      qc.invalidateQueries({ queryKey: ['my-payments'] });
      addToast({ variant: 'success', title: 'Refund Requested', message: 'Your refund request is under review.' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  return (
    <Card className="p-6 space-y-5">
      <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.payments')}</h1>

      <Table
        data={payments}
        emptyTitle="No payment transactions yet"
        columns={[
          { key: 'transactionRef', header: 'Transaction Ref' },
          {
            key: 'amount',
            header: t('payment.amount'),
            render: (r) => formatCurrencyINR(r.amount, i18n.language),
          },
          { key: 'method', header: t('payment.method'), render: (r) => r.method || r.provider },
          {
            key: 'status',
            header: t('payment.status'),
            render: (r) => (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-[#071C42]">
                {r.status}
              </span>
            ),
          },
          {
            key: 'createdAt',
            header: 'Date',
            render: (r) => formatLocalizedDate(r.createdAt, i18n.language),
          },
          {
            key: 'actions',
            header: 'Action',
            render: (r) =>
              r.status === 'CAPTURED' ? (
                <Button variant="outline" size="sm" onClick={() => setRefundTarget(r)}>
                  {t('payment.requestRefund')}
                </Button>
              ) : null,
          },
        ]}
      />

      <Modal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={t('payment.requestRefund')}
        subtitle={refundTarget?.transactionRef}
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Reason for refund request (min 5 characters)..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setRefundTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={refundReason.trim().length < 5}
              loading={refundMutation.isPending}
              onClick={() => refundMutation.mutate()}
            >
              Submit Refund Request
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}

export function InvoicesPage() {
  const { t, i18n } = useTranslation('portal');
  const addToast = useToastStore((s) => s.addToast);
  const { data: invoices = [] } = useQuery({ queryKey: ['my-invoices'], queryFn: portalApi.getMyInvoices });

  const handleDownload = async (inv) => {
    try {
      await portalApi.downloadInvoicePdf(inv._id, inv.invoiceNumber);
    } catch (err) {
      addToast({ variant: 'error', title: 'Download Failed', message: err.message });
    }
  };

  return (
    <Card className="p-6 space-y-5">
      <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.invoices')}</h1>
      <Table
        data={invoices}
        emptyTitle="No invoices issued yet"
        emptyDescription="Invoices are automatically generated once a payment is captured."
        columns={[
          { key: 'invoiceNumber', header: 'Invoice #' },
          {
            key: 'totalAmount',
            header: t('payment.amount'),
            render: (r) => formatCurrencyINR(r.totalAmount, i18n.language),
          },
          { key: 'status', header: 'Status' },
          {
            key: 'issuedAt',
            header: 'Issued',
            render: (r) => formatLocalizedDate(r.issuedAt, i18n.language),
          },
          {
            key: 'pdf',
            header: 'Receipt',
            render: (r) => (
              <Button variant="primary" size="sm" onClick={() => handleDownload(r)}>
                <Download className="h-4 w-4" />
                {t('payment.downloadPdf')}
              </Button>
            ),
          },
        ]}
      />
    </Card>
  );
}

export function NotificationsPage() {
  const { t, i18n } = useTranslation('portal');
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: notifications = [] } = useQuery({
    queryKey: ['my-notifications'],
    queryFn: portalApi.getMyNotifications,
  });

  const markReadMutation = useMutation({
    mutationFn: portalApi.markNotificationRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: portalApi.markAllNotificationsRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-notifications'] }),
  });

  const handleNavigate = (notif) => {
    if (!notif.isRead) markReadMutation.mutate(notif._id);
    if (notif.relatedEntity?.kind === 'booking' && notif.relatedEntity?.id) {
      navigate(`/portal/bookings/${notif.relatedEntity.id}`);
    } else if (notif.relatedEntity?.kind === 'payment') {
      navigate('/portal/payments');
    } else if (notif.relatedEntity?.kind === 'ticket') {
      navigate('/portal/support');
    }
  };

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.notifications')}</h1>
        {notifications.some((n) => !n.isRead) && (
          <Button variant="outline" size="sm" onClick={() => markAllMutation.mutate()}>
            <CheckCheck className="h-4 w-4" />
            {t('notifications.markAllRead')}
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState title="No notifications yet" />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <div
              key={item._id}
              onClick={() => handleNavigate(item)}
              className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                item.isRead
                  ? 'bg-white border-slate-200'
                  : 'bg-[#F7FAFF] border-[#19A7A0]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#071C42]">{item.title}</p>
                <span className="text-[11px] text-slate-400">
                  {formatLocalizedDate(item.createdAt, i18n.language)}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{item.message}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
