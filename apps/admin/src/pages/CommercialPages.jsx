import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { Button, Card, Modal, Table, Tabs, useToastStore } from '@safetrue/ui';
import { formatCurrencyINR } from '@safetrue/localization';
import { adminApi, downloadProtectedFile, useAdminAuthStore } from '../adminApi.js';

export function BookingsAndQuotesPage() {
  const token = useAdminAuthStore((s) => s.token);
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [quoteBooking, setQuoteBooking] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    baseAmount: 25000,
    serviceCharges: 2500,
    taxRate: 18,
    discountAmount: 0,
    termsAndConditions: 'Standard SAFETRUE deployment terms apply.',
    validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  });

  const { data: bookings = [] } = useQuery({ queryKey: ['admin-bookings'], queryFn: () => adminApi.getBookings(token) });
  const { data: quotations = [] } = useQuery({ queryKey: ['admin-quotations'], queryFn: () => adminApi.getQuotations(token) });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.transitionBookingStatus(token, id, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-bookings'] });
      addToast({ variant: 'success', title: 'Booking Updated' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const sendQuoteMutation = useMutation({
    mutationFn: () => adminApi.createQuotation(token, { bookingId: quoteBooking._id, ...quoteForm }),
    onSuccess: () => {
      setQuoteBooking(null);
      qc.invalidateQueries({ queryKey: ['admin-bookings'] });
      qc.invalidateQueries({ queryKey: ['admin-quotations'] });
      addToast({ variant: 'success', title: 'Quotation Sent' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Bookings &amp; Quotations</h1>
      <Tabs
        defaultTab="bookings"
        tabs={[
          {
            id: 'bookings',
            label: `Bookings (${bookings.length})`,
            content: (
              <Table
                data={bookings}
                emptyTitle="No bookings yet"
                columns={[
                  { key: 'referenceCode', header: 'Ref' },
                  { key: 'customerName', header: 'Customer' },
                  { key: 'serviceSlug', header: 'Service' },
                  { key: 'location', header: 'Location' },
                  { key: 'status', header: 'Status' },
                  {
                    key: 'actions',
                    header: 'Actions',
                    render: (row) => (
                      <div className="flex flex-wrap gap-1.5">
                        {['PENDING', 'UNDER_REVIEW', 'QUOTE_SENT'].includes(row.status) && (
                          <Button variant="accent" size="sm" onClick={() => setQuoteBooking(row)}>Send Quote</Button>
                        )}
                        {row.status === 'CONFIRMED' && (
                          <Button variant="primary" size="sm" onClick={() => statusMutation.mutate({ id: row._id, status: 'ASSIGNED' })}>Assign</Button>
                        )}
                        {row.status === 'ASSIGNED' && (
                          <Button variant="teal" size="sm" onClick={() => statusMutation.mutate({ id: row._id, status: 'IN_PROGRESS' })}>Start</Button>
                        )}
                        {row.status === 'IN_PROGRESS' && (
                          <Button variant="primary" size="sm" onClick={() => statusMutation.mutate({ id: row._id, status: 'COMPLETED' })}>Complete</Button>
                        )}
                      </div>
                    ),
                  },
                ]}
              />
            ),
          },
          {
            id: 'quotations',
            label: `Quotations (${quotations.length})`,
            content: (
              <Table
                data={quotations}
                emptyTitle="No quotations issued yet"
                columns={[
                  { key: 'quotationNumber', header: 'Quote #' },
                  { key: 'totalAmount', header: 'Total (INR)', render: (q) => formatCurrencyINR(q.totalAmount) },
                  { key: 'status', header: 'Status' },
                  { key: 'validUntil', header: 'Valid Until', render: (q) => new Date(q.validUntil).toLocaleDateString() },
                ]}
              />
            ),
          },
        ]}
      />

      <Modal open={Boolean(quoteBooking)} onClose={() => setQuoteBooking(null)} title={`Generate Quotation — ${quoteBooking?.referenceCode}`}>
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder="Base INR" value={quoteForm.baseAmount} onChange={(e) => setQuoteForm({ ...quoteForm, baseAmount: Number(e.target.value) })} className="rounded-xl border border-slate-200 px-3 py-2" />
            <input type="number" placeholder="Service Charges" value={quoteForm.serviceCharges} onChange={(e) => setQuoteForm({ ...quoteForm, serviceCharges: Number(e.target.value) })} className="rounded-xl border border-slate-200 px-3 py-2" />
            <input type="number" placeholder="Tax %" value={quoteForm.taxRate} onChange={(e) => setQuoteForm({ ...quoteForm, taxRate: Number(e.target.value) })} className="rounded-xl border border-slate-200 px-3 py-2" />
            <input type="number" placeholder="Discount INR" value={quoteForm.discountAmount} onChange={(e) => setQuoteForm({ ...quoteForm, discountAmount: Number(e.target.value) })} className="rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <input type="date" value={quoteForm.validUntil} onChange={(e) => setQuoteForm({ ...quoteForm, validUntil: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <textarea rows={2} value={quoteForm.termsAndConditions} onChange={(e) => setQuoteForm({ ...quoteForm, termsAndConditions: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <Button variant="accent" className="w-full" loading={sendQuoteMutation.isPending} onClick={() => sendQuoteMutation.mutate()}>
            Send Quotation
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function InquiriesPage() {
  const token = useAdminAuthStore((s) => s.token);
  const qc = useQueryClient();
  const { data: inquiries = [] } = useQuery({ queryKey: ['admin-inquiries'], queryFn: () => adminApi.getInquiries(token) });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateInquiry(token, id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-inquiries'] }),
  });

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Inquiry Management</h1>
      <Table
        data={inquiries}
        emptyTitle="No contact inquiries yet"
        columns={[
          { key: 'referenceCode', header: 'Ref' },
          { key: 'fullName', header: 'Name' },
          { key: 'phone', header: 'Phone' },
          { key: 'category', header: 'Category' },
          { key: 'status', header: 'Status' },
          {
            key: 'action',
            header: 'Update',
            render: (r) => (
              <select
                value={r.status}
                onChange={(e) => updateMutation.mutate({ id: r._id, status: e.target.value })}
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
              >
                {['new', 'in_review', 'quoted', 'scheduled', 'active', 'closed'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            ),
          },
        ]}
      />
    </div>
  );
}

export function UserSubmissionsPage() {
  const token = useAdminAuthStore((s) => s.token);
  const { data } = useQuery({
    queryKey: ['admin-user-submissions'],
    queryFn: () => adminApi.getUserSubmissions(token),
  });

  const tabs = [
    {
      id: 'inquiries',
      label: `Inquiries (${data?.counts?.inquiries ?? 0})`,
      content: (
        <Table
          data={data?.inquiries || []}
          emptyTitle="No user inquiries"
          columns={[
            { key: 'referenceCode', header: 'Ref' },
            { key: 'fullName', header: 'Name' },
            { key: 'phone', header: 'Phone' },
            { key: 'email', header: 'Email' },
            { key: 'category', header: 'Category' },
            { key: 'serviceSlug', header: 'Service' },
            { key: 'message', header: 'Message' },
          ]}
        />
      ),
    },
    {
      id: 'quotes',
      label: `Quotes (${data?.counts?.quotes ?? 0})`,
      content: (
        <Table
          data={data?.quotes || []}
          emptyTitle="No quote requests"
          columns={[
            { key: 'referenceCode', header: 'Ref' },
            { key: 'fullName', header: 'Name' },
            { key: 'phone', header: 'Phone' },
            { key: 'organization', header: 'Organization' },
            { key: 'serviceSlug', header: 'Service' },
            { key: 'industry', header: 'Industry' },
            { key: 'location', header: 'Location' },
          ]}
        />
      ),
    },
    {
      id: 'applications',
      label: `Applications (${data?.counts?.applications ?? 0})`,
      content: (
        <Table
          data={data?.applications || []}
          emptyTitle="No job applications"
          columns={[
            { key: 'referenceCode', header: 'Ref' },
            { key: 'fullName', header: 'Name' },
            { key: 'phone', header: 'Phone' },
            { key: 'positionTitle', header: 'Position' },
            { key: 'experienceYears', header: 'Experience' },
            { key: 'location', header: 'Location' },
          ]}
        />
      ),
    },
    {
      id: 'bookings',
      label: `Bookings (${data?.counts?.bookings ?? 0})`,
      content: (
        <Table
          data={data?.bookings || []}
          emptyTitle="No user bookings"
          columns={[
            { key: 'referenceCode', header: 'Ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'customerEmail', header: 'Email' },
            { key: 'serviceSlug', header: 'Service' },
            { key: 'location', header: 'Location' },
            { key: 'shiftRequirement', header: 'Shift' },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#071C42]">User Submissions (Admin Only)</h1>
        <p className="text-xs text-slate-500 mt-1">
          Dedicated feed containing only data submitted by users via /api/v1/admin/user-submissions
        </p>
      </div>
      <Tabs tabs={tabs} defaultTab="inquiries" />
    </div>
  );
}

export function PaymentsAndInvoicesPage() {
  const token = useAdminAuthStore((s) => s.token);
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const { data: payments = [] } = useQuery({ queryKey: ['admin-payments'], queryFn: () => adminApi.getPayments(token) });
  const { data: refunds = [] } = useQuery({ queryKey: ['admin-refunds'], queryFn: () => adminApi.getRefunds(token) });

  const refundMutation = useMutation({
    mutationFn: ({ id, decision }) => adminApi.decideRefund(token, id, decision),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-refunds'] });
      qc.invalidateQueries({ queryKey: ['admin-payments'] });
      addToast({ variant: 'success', title: 'Refund Processed' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Payments, Refunds &amp; Reconciliation</h1>
        <Button variant="outline" size="sm" onClick={() => downloadProtectedFile('/admin/analytics/revenue/csv', token, 'safetrue-payments-report.csv')}>
          <Download className="h-4 w-4" /> Export Payments CSV
        </Button>
      </div>

      <Tabs
        defaultTab="payments"
        tabs={[
          {
            id: 'payments',
            label: `Transactions (${payments.length})`,
            content: (
              <Table
                data={payments}
                emptyTitle="No payment transactions yet"
                columns={[
                  { key: 'transactionRef', header: 'Tx Ref' },
                  { key: 'providerOrderId', header: 'Gateway Order' },
                  { key: 'amount', header: 'Amount', render: (r) => formatCurrencyINR(r.amount) },
                  { key: 'status', header: 'Status' },
                  { key: 'webhookVerified', header: 'Webhook', render: (r) => (r.webhookVerified ? 'Verified' : 'Pending') },
                ]}
              />
            ),
          },
          {
            id: 'refunds',
            label: `Refund Requests (${refunds.length})`,
            content: (
              <Table
                data={refunds}
                emptyTitle="No refund requests"
                columns={[
                  { key: 'refundRef', header: 'Refund Ref' },
                  { key: 'amount', header: 'Amount', render: (r) => formatCurrencyINR(r.amount) },
                  { key: 'reason', header: 'Reason' },
                  { key: 'status', header: 'Status' },
                  {
                    key: 'actions',
                    header: 'Decision',
                    render: (r) =>
                      r.status === 'REQUESTED' ? (
                        <div className="flex gap-1.5">
                          <Button variant="teal" size="sm" onClick={() => refundMutation.mutate({ id: r._id, decision: 'APPROVE' })}>Approve</Button>
                          <Button variant="danger" size="sm" onClick={() => refundMutation.mutate({ id: r._id, decision: 'REJECT' })}>Reject</Button>
                        </div>
                      ) : null,
                  },
                ]}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

export function BiAnalyticsPage() {
  const token = useAdminAuthStore((s) => s.token);
  const { data: ops } = useQuery({ queryKey: ['admin-analytics'], queryFn: () => adminApi.getAnalytics(token) });
  const { data: rev } = useQuery({ queryKey: ['admin-revenue'], queryFn: () => adminApi.getRevenueAnalytics(token) });

  const metrics = [
    { label: 'Net Revenue', value: formatCurrencyINR(rev?.netRevenue ?? 0) },
    { label: 'Payment Success Rate', value: `${rev?.paymentSuccessRatePct ?? 0}%` },
    { label: 'Quotation Conversion Rate', value: `${ops?.quotationConversionRatePct ?? 0}%` },
    { label: 'Booking Completion Rate', value: `${ops?.completionRatePct ?? 0}%` },
    { label: 'Booking Cancellation Rate', value: `${ops?.cancellationRatePct ?? 0}%` },
    { label: 'Unfilled Duty Shifts', value: ops?.unfilledShiftsCount ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold text-[#071C42]">Business Intelligence &amp; Reports</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => downloadProtectedFile('/analytics/export/csv', token, 'safetrue-bi-report.csv')}>
            <Download className="h-4 w-4" /> CSV Report
          </Button>
          <Button variant="primary" size="sm" onClick={() => downloadProtectedFile('/analytics/export/pdf', token, 'safetrue-bi-report.pdf')}>
            <Download className="h-4 w-4" /> PDF Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((m) => (
          <Card key={m.label} className="p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase">{m.label}</p>
            <p className="font-display text-2xl font-extrabold text-[#071C42] mt-1">{m.value}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
