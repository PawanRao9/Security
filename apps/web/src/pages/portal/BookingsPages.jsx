import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Clock, CreditCard, ShieldAlert } from 'lucide-react';
import { bookingCreateSchema } from '@safetrue/validation';
import { Button, Card, EmptyState, Table, useToastStore } from '@safetrue/ui';
import { formatCurrencyINR, formatLocalizedDate } from '@safetrue/localization';
import { portalApi } from '../../services/portalApi.js';
import { FALLBACK_SERVICES } from '../../services/fallbackData.js';

export function CreateBookingPage() {
  const { t } = useTranslation('portal');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const addToast = useToastStore((s) => s.addToast);

  const initialServiceSlug = searchParams.get('service') || 'security-guard-services';
  const initialService = FALLBACK_SERVICES.find((s) => s.slug === initialServiceSlug) || FALLBACK_SERVICES[0];

  const { data: addresses = [] } = useQuery({ queryKey: ['my-addresses'], queryFn: portalApi.getAddresses });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(bookingCreateSchema),
    defaultValues: {
      serviceSlug: initialService.slug,
      serviceCategory: initialService.category,
      shiftRequirement: '24x7',
      expectedDuration: '12 Months',
    },
  });

  useEffect(() => {
    const paramSlug = searchParams.get('service');
    if (!paramSlug) return;
    const found = FALLBACK_SERVICES.find((s) => s.slug === paramSlug);
    if (found) {
      setValue('serviceSlug', found.slug);
      setValue('serviceCategory', found.category);
    }
  }, [searchParams, setValue]);

  const serviceSlug = watch('serviceSlug');
  const isCctv = serviceSlug === 'cctv-installation-surveillance';
  const isGuardOrManpower =
    serviceSlug === 'security-guard-services' || serviceSlug === 'manpower-supply';

  const mutation = useMutation({
    mutationFn: portalApi.createBooking,
    onSuccess: (booking) => {
      addToast({
        variant: 'success',
        title: `Booking ${booking.referenceCode}`,
        message: 'Your booking request has been submitted.',
      });
      navigate(`/portal/bookings/${booking._id}`);
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const inputClass =
    'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#071C42] bg-white focus:outline-none focus:ring-2 focus:ring-[#19A7A0]/50';

  return (
    <Card className="p-6 sm:p-8 space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-[#071C42]">{t('booking.createTitle')}</h1>

      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">Service *</label>
            <select
              {...register('serviceSlug')}
              onChange={(e) => {
                const svc = FALLBACK_SERVICES.find((s) => s.slug === e.target.value);
                setValue('serviceSlug', e.target.value);
                if (svc) setValue('serviceCategory', svc.category);
              }}
              className={inputClass}
            >
              {FALLBACK_SERVICES.map((svc) => (
                <option key={svc.slug} value={svc.slug}>
                  {svc.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">Service Category</label>
            <input {...register('serviceCategory')} readOnly className={`${inputClass} bg-slate-50`} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-[#071C42] mb-1">Saved Address (Optional)</label>
              <select
                onChange={(e) => {
                  const found = addresses.find((a) => a._id === e.target.value);
                  if (found) {
                    setValue('addressId', found._id);
                    setValue('location', `${found.line1}, ${found.city}, ${found.state} ${found.postalCode}`);
                  }
                }}
                className={inputClass}
              >
                <option value="">-- Choose saved address --</option>
                {addresses.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.label} — {a.city}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={addresses.length > 0 ? '' : 'sm:col-span-2'}>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('booking.location')} *</label>
            <input {...register('location')} placeholder="Charampa, Bhadrak, Odisha" className={inputClass} />
            {errors.location && <p className="text-xs text-red-600 mt-1">{errors.location.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('booking.startDate')} *</label>
            <input type="date" {...register('startDate')} className={inputClass} />
            {errors.startDate && <p className="text-xs text-red-600 mt-1">{errors.startDate.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('booking.duration')} *</label>
            <input {...register('expectedDuration')} placeholder="e.g. 6 Months / 1 Year" className={inputClass} />
            {errors.expectedDuration && (
              <p className="text-xs text-red-600 mt-1">{errors.expectedDuration.message}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('booking.shift')}</label>
            <select {...register('shiftRequirement')} className={inputClass}>
              <option value="24x7">24/7 Round-the-Clock</option>
              <option value="day">Day Shift</option>
              <option value="night">Night Shift</option>
              <option value="custom">Custom Schedule</option>
            </select>
          </div>
        </div>

        {isGuardOrManpower && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#071C42] mb-1">
                {t('booking.personnelCount')}
              </label>
              <input type="number" min="1" {...register('personnelCount')} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#071C42] mb-1">
                {t('booking.qualifications')}
              </label>
              <input {...register('qualifications')} placeholder="e.g. Ex-servicemen / Licensed / Trained" className={inputClass} />
            </div>
          </div>
        )}

        {isCctv && (
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('booking.cameraCount')}</label>
            <input type="number" min="1" {...register('cameraCount')} className={inputClass} />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('booking.requirements')} *</label>
          <textarea rows={3} {...register('requirements')} className={inputClass} />
          {errors.requirements && <p className="text-xs text-red-600 mt-1">{errors.requirements.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('booking.instructions')}</label>
          <textarea rows={2} {...register('specialInstructions')} className={inputClass} />
        </div>

        <Button type="submit" variant="accent" size="lg" loading={mutation.isPending}>
          Submit Service Booking
        </Button>
      </form>
    </Card>
  );
}

export function BookingHistoryPage() {
  const { t, i18n } = useTranslation('portal');
  const { data: bookings = [] } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => portalApi.getMyBookings(),
  });

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.bookings')}</h1>
        <Link to="/portal/book">
          <Button variant="accent" size="sm">
            {t('dashboard.quickBooking')}
          </Button>
        </Link>
      </div>

      <Table
        data={bookings}
        emptyTitle="No bookings yet"
        emptyDescription="Submit your first security or manpower booking request."
        columns={[
          {
            key: 'referenceCode',
            header: t('booking.reference'),
            render: (row) => (
              <Link to={`/portal/bookings/${row._id}`} className="font-bold text-[#123D78] hover:underline">
                {row.referenceCode}
              </Link>
            ),
          },
          { key: 'serviceSlug', header: 'Service' },
          { key: 'location', header: t('booking.location') },
          {
            key: 'startDate',
            header: t('booking.startDate'),
            render: (row) => formatLocalizedDate(row.startDate, i18n.language),
          },
          {
            key: 'status',
            header: t('booking.status'),
            render: (row) => (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#071C42] text-[#F5C928]">
                {row.status}
              </span>
            ),
          },
        ]}
      />
    </Card>
  );
}

export function BookingDetailPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation('portal');
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [modText, setModText] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [checkoutOrder, setCheckoutOrder] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['booking-detail', id],
    queryFn: () => portalApi.getBookingDetail(id),
  });

  const quoteMutation = useMutation({
    mutationFn: ({ quotationId, decision }) => portalApi.respondToQuotation(quotationId, decision),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['booking-detail', id] });
      addToast({ variant: 'success', title: 'Quotation Updated', message: 'Your decision has been recorded.' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const createOrderMutation = useMutation({
    mutationFn: ({ bookingId, quotationId }) => portalApi.createPaymentOrder({ bookingId, quotationId }),
    onSuccess: (order) => {
      setCheckoutOrder(order);
    },
    onError: (err) => addToast({ variant: 'error', title: 'Order Error', message: err.message }),
  });

  const modMutation = useMutation({
    mutationFn: () => portalApi.requestBookingModification(id, modText),
    onSuccess: () => {
      setModText('');
      qc.invalidateQueries({ queryKey: ['booking-detail', id] });
      addToast({ variant: 'success', title: 'Sent', message: 'Modification request submitted.' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const cancelMutation = useMutation({
    mutationFn: () => portalApi.cancelBooking(id, cancelReason),
    onSuccess: () => {
      setCancelReason('');
      qc.invalidateQueries({ queryKey: ['booking-detail', id] });
      addToast({ variant: 'info', title: 'Updated', message: 'Cancellation request processed.' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  if (isLoading) return <Card className="p-8">Loading booking details...</Card>;
  if (!data?.booking) return <EmptyState title="Booking not found" />;

  const { booking, quotations = [] } = data;
  const activeQuote = booking.activeQuotationId || quotations[0];

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">{t('booking.reference')}</p>
            <h1 className="font-display text-2xl font-extrabold text-[#071C42]">{booking.referenceCode}</h1>
          </div>
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#071C42] text-[#F5C928]">
            {booking.status}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Service</p>
            <p className="font-semibold text-[#071C42]">{booking.serviceSlug}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('booking.location')}</p>
            <p className="font-semibold text-[#071C42]">{booking.location}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t('booking.startDate')}</p>
            <p className="font-semibold text-[#071C42]">
              {formatLocalizedDate(booking.startDate, i18n.language)}
            </p>
          </div>
        </div>
        <p className="text-sm text-slate-600 mt-4">{booking.requirements}</p>
      </Card>

      {/* Active Quotation & Razorpay Sandbox Checkout */}
      {activeQuote && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg text-[#071C42]">
              {t('quotation.title')} — {activeQuote.quotationNumber}
            </h2>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-[#123D78]">
              {activeQuote.status}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-[#F7FAFF] p-4 rounded-xl">
            <div>
              <p className="text-xs text-slate-500">{t('quotation.baseAmount')}</p>
              <p className="font-bold">{formatCurrencyINR(activeQuote.baseAmount, i18n.language)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t('quotation.tax')}</p>
              <p className="font-bold">{formatCurrencyINR(activeQuote.taxAmount, i18n.language)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t('quotation.discount')}</p>
              <p className="font-bold">{formatCurrencyINR(activeQuote.discountAmount, i18n.language)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t('quotation.total')}</p>
              <p className="font-extrabold text-[#123D78] text-base">
                {formatCurrencyINR(activeQuote.totalAmount, i18n.language)}
              </p>
            </div>
          </div>

          {activeQuote.status === 'SENT' && (
            <div className="flex flex-wrap gap-3">
              <Button
                variant="accent"
                onClick={() => quoteMutation.mutate({ quotationId: activeQuote._id, decision: 'ACCEPT' })}
              >
                <CheckCircle2 className="h-4 w-4" />
                {t('quotation.accept')}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  quoteMutation.mutate({ quotationId: activeQuote._id, decision: 'REQUEST_MODIFICATION' })
                }
              >
                {t('quotation.modify')}
              </Button>
              <Button
                variant="danger"
                onClick={() => quoteMutation.mutate({ quotationId: activeQuote._id, decision: 'REJECT' })}
              >
                {t('quotation.reject')}
              </Button>
            </div>
          )}

          {activeQuote.status === 'ACCEPTED' && booking.status === 'AWAITING_PAYMENT' && (
            <div className="space-y-3 pt-2">
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-[#19A7A0]" />
                {t('payment.sandboxNotice')}
              </p>
              <Button
                variant="accent"
                loading={createOrderMutation.isPending}
                onClick={() =>
                  createOrderMutation.mutate({ bookingId: booking._id, quotationId: activeQuote._id })
                }
              >
                <CreditCard className="h-4 w-4" />
                {t('payment.payNow')}
              </Button>

              {checkoutOrder && (
                <div className="rounded-xl border border-[#19A7A0] bg-[#F7FAFF] p-4 text-xs space-y-1.5">
                  <p className="font-bold text-[#071C42]">
                    Razorpay Sandbox Order Created: {checkoutOrder.orderId}
                  </p>
                  <p>Transaction Ref: {checkoutOrder.transactionRef}</p>
                  <p>
                    Server-Calculated Amount: {formatCurrencyINR(checkoutOrder.amount, i18n.language)} (
                    {checkoutOrder.amountPaise} paise)
                  </p>
                  <p className="text-slate-500">
                    Payment status remains CREATED/AUTHORIZED until a verified Razorpay webhook settles CAPTURED.
                  </p>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Timeline */}
      <Card className="p-6">
        <h2 className="font-bold text-base text-[#071C42] mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5 text-[#19A7A0]" />
          {t('booking.timeline')}
        </h2>
        <div className="space-y-3">
          {booking.timeline?.map((entry, idx) => (
            <div key={idx} className="flex items-start gap-3 text-xs border-l-2 border-[#19A7A0] pl-3 py-1">
              <div>
                <p className="font-bold text-[#071C42]">{entry.status}</p>
                <p className="text-slate-600">{entry.note}</p>
                <p className="text-slate-400 mt-0.5">{formatLocalizedDate(entry.timestamp, i18n.language)}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Modification & Cancellation Requests */}
      {!['CANCELLED', 'REJECTED', 'COMPLETED', 'REFUNDED'].includes(booking.status) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-5 space-y-3">
            <h3 className="font-bold text-sm text-[#071C42]">{t('booking.requestModification')}</h3>
            <textarea
              rows={2}
              value={modText}
              onChange={(e) => setModText(e.target.value)}
              placeholder="Describe schedule or headcount changes..."
              className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
            />
            <Button
              variant="outline"
              size="sm"
              disabled={modText.trim().length < 10}
              loading={modMutation.isPending}
              onClick={() => modMutation.mutate()}
            >
              {t('booking.requestModification')}
            </Button>
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="font-bold text-sm text-red-700">{t('booking.cancelBooking')}</h3>
            <textarea
              rows={2}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation..."
              className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
            />
            <Button
              variant="danger"
              size="sm"
              disabled={cancelReason.trim().length < 5}
              loading={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              {t('booking.cancelBooking')}
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
