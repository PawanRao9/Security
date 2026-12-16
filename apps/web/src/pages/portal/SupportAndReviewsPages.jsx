import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { reviewSchema, supportTicketCreateSchema } from '@safetrue/validation';
import { Button, Card, EmptyState, ServiceCard, useToastStore } from '@safetrue/ui';
import { portalApi } from '../../services/portalApi.js';
import { publicApi } from '../../services/api.js';
import { FALLBACK_SERVICES } from '../../services/fallbackData.js';

export function SupportTicketsPage() {
  const { t } = useTranslation('portal');
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [replyBody, setReplyBody] = useState('');

  const { data: tickets = [] } = useQuery({ queryKey: ['my-tickets'], queryFn: portalApi.getMyTickets });
  const { data: activeTicket } = useQuery({
    queryKey: ['ticket-detail', selectedTicketId],
    queryFn: () => portalApi.getTicketDetail(selectedTicketId),
    enabled: Boolean(selectedTicketId),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(supportTicketCreateSchema),
    defaultValues: { category: 'GENERAL', priority: 'MEDIUM' },
  });

  const createMutation = useMutation({
    mutationFn: portalApi.createTicket,
    onSuccess: (tkt) => {
      reset({ category: 'GENERAL', priority: 'MEDIUM' });
      qc.invalidateQueries({ queryKey: ['my-tickets'] });
      setSelectedTicketId(tkt._id);
      addToast({ variant: 'success', title: `Ticket ${tkt.ticketNumber}` });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const replyMutation = useMutation({
    mutationFn: () => portalApi.replyToTicket(selectedTicketId, replyBody),
    onSuccess: () => {
      setReplyBody('');
      qc.invalidateQueries({ queryKey: ['ticket-detail', selectedTicketId] });
    },
  });

  const inputClass = 'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.support')}</h1>
        <form onSubmit={handleSubmit((vals) => createMutation.mutate(vals))} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select {...register('category')} className={inputClass}>
              <option value="GENERAL">General</option>
              <option value="BOOKING">Booking</option>
              <option value="BILLING">Billing</option>
              <option value="SERVICE_QUALITY">Service Quality</option>
              <option value="TECHNICAL">Technical / CCTV</option>
            </select>
            <select {...register('priority')} className={inputClass}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
            <input {...register('subject')} placeholder="Subject *" className={inputClass} />
          </div>
          {errors.subject && <p className="text-xs text-red-600">{errors.subject.message}</p>}
          <textarea rows={2} {...register('message')} placeholder="Describe your issue..." className={inputClass} />
          {errors.message && <p className="text-xs text-red-600">{errors.message.message}</p>}
          <Button type="submit" variant="accent" size="sm" loading={createMutation.isPending}>
            Create Support Ticket
          </Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <Card className="md:col-span-5 p-4 space-y-2">
          <h2 className="font-bold text-sm text-[#071C42] mb-2">My Tickets ({tickets.length})</h2>
          {tickets.length === 0 ? (
            <EmptyState title="No tickets yet" />
          ) : (
            tickets.map((tkt) => (
              <button
                key={tkt._id}
                type="button"
                onClick={() => setSelectedTicketId(tkt._id)}
                className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer ${
                  selectedTicketId === tkt._id ? 'bg-[#071C42] text-white' : 'bg-[#F7FAFF] border-slate-200'
                }`}
              >
                <p className="font-bold">{tkt.ticketNumber} — {tkt.status}</p>
                <p className="truncate mt-0.5">{tkt.subject}</p>
              </button>
            ))
          )}
        </Card>

        <Card className="md:col-span-7 p-5 space-y-4">
          {!activeTicket ? (
            <EmptyState title="Select a ticket" description="Choose a ticket from the list to view messages." />
          ) : (
            <>
              <div className="border-b border-slate-100 pb-3">
                <p className="text-xs font-bold text-[#19A7A0]">{activeTicket.ticketNumber} • {activeTicket.status}</p>
                <h3 className="font-bold text-base text-[#071C42]">{activeTicket.subject}</h3>
              </div>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {activeTicket.messages?.map((m, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-[#F7FAFF] text-xs">
                    <p className="font-bold text-[#071C42]">{m.senderName || m.senderRole}</p>
                    <p className="text-slate-700 mt-1">{m.body}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write a reply..."
                  className={inputClass}
                />
                <Button
                  variant="primary"
                  size="sm"
                  disabled={replyBody.trim().length < 2}
                  onClick={() => replyMutation.mutate()}
                >
                  Send
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

export function ReviewsRatingsPage() {
  const { t } = useTranslation('portal');
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const { data: reviews = [] } = useQuery({ queryKey: ['my-reviews'], queryFn: portalApi.getMyReviews });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: { serviceSlug: 'security-guard-services', rating: 5 },
  });

  const mutation = useMutation({
    mutationFn: portalApi.submitReview,
    onSuccess: () => {
      reset({ serviceSlug: 'security-guard-services', rating: 5 });
      qc.invalidateQueries({ queryKey: ['my-reviews'] });
      addToast({ variant: 'success', title: 'Submitted', message: 'Review sent for verification.' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const inputClass = 'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.reviews')}</h1>
        <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-3 max-w-xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select {...register('serviceSlug')} className={inputClass}>
              {FALLBACK_SERVICES.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </select>
            <select {...register('rating')} className={inputClass}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>
          <input {...register('title')} placeholder="Review Title *" className={inputClass} />
          {errors.title && <p className="text-xs text-red-600">{errors.title.message}</p>}
          <textarea rows={3} {...register('comment')} placeholder="Share your experience..." className={inputClass} />
          {errors.comment && <p className="text-xs text-red-600">{errors.comment.message}</p>}
          <Button type="submit" variant="accent" size="sm" loading={mutation.isPending}>
            Submit Review
          </Button>
        </form>
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="font-bold text-base text-[#071C42]">My Submitted Reviews</h2>
        {reviews.length === 0 ? (
          <EmptyState title="No reviews submitted yet" />
        ) : (
          reviews.map((rev) => (
            <div key={rev._id} className="p-4 rounded-xl border border-slate-200 bg-[#F7FAFF]">
              <div className="flex items-center justify-between">
                <p className="font-bold text-sm text-[#071C42]">{rev.title}</p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5C928] bg-[#071C42] px-2.5 py-0.5 rounded-full">
                  <Star className="h-3.5 w-3.5" /> {rev.rating}/5
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{rev.comment}</p>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

export function PortalBrowseServicesPage() {
  const { data: services = [] } = useQuery({ queryKey: ['services'], queryFn: publicApi.getServices });
  const serviceList = services.length > 0 ? services : FALLBACK_SERVICES;
  return (
    <div className="space-y-5">
      <h1 className="font-display text-xl font-extrabold text-[#071C42]">Browse Services</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {serviceList.map((svc) => (
          <ServiceCard
            key={svc.slug}
            service={svc}
            title={svc.title}
            shortDescription={svc.shortDescription}
            features={svc.features}
          />
        ))}
      </div>
    </div>
  );
}

export function PortalServiceDetailPage() {
  const { slug } = useParams();
  const svc = FALLBACK_SERVICES.find((s) => s.slug === slug);
  if (!svc) return <EmptyState title="Service not found" />;
  return (
    <Card className="p-6 space-y-4">
      <h1 className="font-display text-2xl font-extrabold text-[#071C42]">{svc.title}</h1>
      <p className="text-sm text-slate-600">{svc.description}</p>
      <div className="flex flex-wrap gap-3">
        <Link to={`/contact?service=${encodeURIComponent(svc.slug)}&category=quotation`}>
          <Button variant="accent">Request a Quote</Button>
        </Link>
        <Link to={`/portal/book?service=${encodeURIComponent(svc.slug)}`}>
          <Button variant="outline">Proceed to Create Booking</Button>
        </Link>
      </div>
    </Card>
  );
}

export function PortalRequestQuotePage() {
  return (
    <Card className="p-6 space-y-4">
      <h1 className="font-display text-xl font-extrabold text-[#071C42]">Request a Dynamic Quotation</h1>
      <p className="text-sm text-slate-600">
        Create a structured service booking inside your portal and our team will issue an itemized quotation
        directly to your dashboard.
      </p>
      <Link to="/portal/book">
        <Button variant="accent">Create Booking &amp; Request Quote</Button>
      </Link>
    </Card>
  );
}
