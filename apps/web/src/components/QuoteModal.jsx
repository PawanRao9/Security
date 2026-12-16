import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { quoteRequestSchema } from '@safetrue/validation';
import { Button, Modal, useToastStore } from '@safetrue/ui';
import { useAppStore } from '../stores/useAppStore.js';
import { useAuthStore } from '../stores/useAuthStore.js';
import { publicApi } from '../services/api.js';
import { FALLBACK_INDUSTRIES, FALLBACK_SERVICES } from '../services/fallbackData.js';

export function QuoteModal() {
  const { quoteModalOpen, selectedServiceSlug, selectedIndustry, closeQuoteModal } = useAppStore();
  const user = useAuthStore((s) => s.user);
  const { t } = useTranslation(['contact', 'common']);
  const addToast = useToastStore((s) => s.addToast);

  const { data: catalogServices = [] } = useQuery({
    queryKey: ['services'],
    queryFn: publicApi.getServices,
    staleTime: 60_000,
  });
  const serviceOptions = catalogServices.length > 0 ? catalogServices : FALLBACK_SERVICES;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(quoteRequestSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      phone: user?.phone || '',
      email: user?.email || '',
      serviceSlug: selectedServiceSlug || 'security-guard-services',
      industry: selectedIndustry || 'Corporate Offices',
      shiftRequirement: '24x7',
    },
  });

  useEffect(() => {
    if (!quoteModalOpen) return;
    if (selectedServiceSlug) setValue('serviceSlug', selectedServiceSlug);
    if (selectedIndustry) setValue('industry', selectedIndustry);
    if (user?.fullName) setValue('fullName', user.fullName);
    if (user?.phone) setValue('phone', user.phone);
    if (user?.email) setValue('email', user.email);
  }, [quoteModalOpen, selectedServiceSlug, selectedIndustry, user, setValue]);

  const mutation = useMutation({
    mutationFn: (payload) => publicApi.submitQuoteRequest(payload),
    onSuccess: (res) => {
      addToast({
        variant: 'success',
        title: `Reference: ${res?.referenceCode || 'Submitted'}`,
        message: t('common:notifications.quoteSubmitted'),
      });
      reset();
      closeQuoteModal();
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: t('common:states.errorTitle'),
        message: err.message || t('common:notifications.submitError'),
      });
    },
  });

  const inputClass =
    'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#071C42] focus:outline-none focus:ring-2 focus:ring-[#19A7A0]/50 focus:border-[#19A7A0]';

  return (
    <Modal
      open={quoteModalOpen}
      onClose={closeQuoteModal}
      title={t('common:nav.requestQuote')}
      subtitle="SAFETRUE Security & Consultancy Pvt. Ltd. — Charampa, Bhadrak"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">
              {t('contact:fields.fullName')} *
            </label>
            <input {...register('fullName')} className={inputClass} />
            {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">
              {t('contact:fields.phone')} *
            </label>
            <input {...register('phone')} placeholder="9205535973" className={inputClass} />
            {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">
              {t('contact:fields.organization')} *
            </label>
            <input {...register('organization')} className={inputClass} />
            {errors.organization && <p className="text-xs text-red-600 mt-1">{errors.organization.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">
              {t('contact:fields.email')}
            </label>
            <input type="email" {...register('email')} className={inputClass} />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">
              {t('contact:fields.serviceSlug')} *
            </label>
            <select {...register('serviceSlug')} className={inputClass}>
              {serviceOptions.map((svc) => (
                <option key={svc.slug} value={svc.slug}>
                  {svc.title}
                </option>
              ))}
            </select>
            {errors.serviceSlug && <p className="text-xs text-red-600 mt-1">{errors.serviceSlug.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">
              {t('contact:fields.industry')} *
            </label>
            <select {...register('industry')} className={inputClass}>
              {FALLBACK_INDUSTRIES.map((ind) => (
                <option key={ind.slug} value={ind.name}>
                  {ind.name}
                </option>
              ))}
            </select>
            {errors.industry && <p className="text-xs text-red-600 mt-1">{errors.industry.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">
              {t('contact:fields.location')} *
            </label>
            <input {...register('location')} placeholder="Bhadrak, Odisha" className={inputClass} />
            {errors.location && <p className="text-xs text-red-600 mt-1">{errors.location.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">
              {t('contact:fields.personnelCount')}
            </label>
            <input
              type="number"
              min="1"
              {...register('personnelCount', {
                setValueAs: (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
              })}
              className={inputClass}
            />
            {errors.personnelCount && <p className="text-xs text-red-600 mt-1">{errors.personnelCount.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">
              {t('contact:fields.shiftRequirement')}
            </label>
            <select {...register('shiftRequirement')} className={inputClass}>
              <option value="24x7">{t('contact:shifts.24x7')}</option>
              <option value="day">{t('contact:shifts.day')}</option>
              <option value="night">{t('contact:shifts.night')}</option>
              <option value="custom">{t('contact:shifts.custom')}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#071C42] mb-1">
            {t('contact:fields.message')}
          </label>
          <textarea rows={3} {...register('notes')} className={inputClass} />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={closeQuoteModal}>
            {t('common:actions.cancel')}
          </Button>
          <Button type="submit" variant="accent" loading={mutation.isPending}>
            {mutation.isPending ? t('common:actions.sending') : t('common:actions.submit')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
