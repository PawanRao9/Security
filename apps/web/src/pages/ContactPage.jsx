import React, { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { contactInquirySchema, INQUIRY_CATEGORIES } from '@safetrue/validation';
import { Button, Card, useToastStore } from '@safetrue/ui';
import { publicApi } from '../services/api.js';
import { useAuthStore } from '../stores/useAuthStore.js';
import { FALLBACK_SERVICES } from '../services/fallbackData.js';
import { PageHeader } from '../components/PageHeader.jsx';

export function ContactPage() {
  const { t, i18n } = useTranslation(['contact', 'common']);
  const { siteConfig } = useOutletContext() || {};
  const user = useAuthStore((s) => s.user);
  const [searchParams] = useSearchParams();
  const addToast = useToastStore((s) => s.addToast);
  const [submittedInquiry, setSubmittedInquiry] = useState(null);

  const phones = siteConfig?.phones || ['9205535973', '8260543220'];
  const address = siteConfig?.address?.full || 'Charampa, Bhadrak, Odisha, 756101, India';
  const email = siteConfig?.email || null;
  const officeHours = siteConfig?.officeHours || null;
  const whatsappNumber = siteConfig?.whatsappNumber || '919205535973';

  const initialCategory = INQUIRY_CATEGORIES.includes(searchParams.get('category'))
    ? searchParams.get('category')
    : 'general';
  const initialService = searchParams.get('service') || '';

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(contactInquirySchema),
    defaultValues: {
      fullName: user?.fullName || '',
      phone: user?.phone || '',
      email: user?.email || '',
      category: initialCategory,
      serviceSlug: initialService,
      message:
        searchParams.get('notes') ||
        (searchParams.get('industry') ? `Sector / Industry: ${searchParams.get('industry')}\n` : ''),
      preferredLanguage: ['en', 'or', 'hi'].includes(i18n.language) ? i18n.language : 'en',
    },
  });

  useEffect(() => {
    setValue('preferredLanguage', ['en', 'or', 'hi'].includes(i18n.language) ? i18n.language : 'en');
  }, [i18n.language, setValue]);

  useEffect(() => {
    const nextCategory = searchParams.get('category');
    if (nextCategory && INQUIRY_CATEGORIES.includes(nextCategory)) {
      setValue('category', nextCategory);
    }
    const nextService = searchParams.get('service');
    if (nextService) {
      setValue('serviceSlug', nextService);
    }
    const nextNotes = searchParams.get('notes');
    const nextIndustry = searchParams.get('industry');
    if (nextNotes) {
      setValue('message', nextNotes);
    } else if (nextIndustry) {
      setValue('message', `Sector / Industry: ${nextIndustry}\n`);
    }
  }, [searchParams, setValue]);

  const mutation = useMutation({
    mutationFn: (payload) => publicApi.submitContactInquiry(payload),
    onSuccess: (res) => {
      setSubmittedInquiry(res);
      addToast({
        variant: 'success',
        title: `Inquiry ${res?.referenceCode || 'Logged'}`,
        message: t('common:notifications.contactSubmitted'),
      });
      reset({
        category: initialCategory,
        serviceSlug: initialService,
        preferredLanguage: ['en', 'or', 'hi'].includes(i18n.language) ? i18n.language : 'en',
      });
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
    'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#071C42] bg-white focus:outline-none focus:ring-2 focus:ring-[#19A7A0]/50 focus:border-[#19A7A0]';

  return (
    <div>
      <PageHeader
        eyebrow="SAFETRUE Operations Desk"
        title={t('contact:pageTitle')}
        subtitle={t('contact:pageSubtitle')}
        breadcrumbs={[{ label: t('common:nav.contact') }]}
      />

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Contact Form */}
          <div className="lg:col-span-7">
            <Card className="p-6 sm:p-8">
              <h2 className="font-display text-2xl font-extrabold text-[#071C42]">
                {t('contact:formTitle')}
              </h2>
              <p className="text-sm text-slate-600 mt-1 mb-6">{t('contact:formSubtitle')}</p>

              {submittedInquiry ? (
                <div className="rounded-2xl bg-[#F7FAFF] border border-[#19A7A0]/40 p-6 text-center space-y-3">
                  <CheckCircle2 className="h-11 w-11 text-[#19A7A0] mx-auto" />
                  <h3 className="text-lg font-bold text-[#071C42]">Inquiry Logged Successfully</h3>
                  <p className="text-sm text-slate-600">
                    Reference Code:{' '}
                    <span className="font-bold text-[#071C42]">{submittedInquiry.referenceCode}</span>
                  </p>
                  <Button variant="primary" size="sm" onClick={() => setSubmittedInquiry(null)}>
                    Send Another Inquiry
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#071C42] mb-1">
                        {t('contact:fields.fullName')} *
                      </label>
                      <input {...register('fullName')} className={inputClass} />
                      {errors.fullName && (
                        <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#071C42] mb-1">
                        {t('contact:fields.phone')} *
                      </label>
                      <input {...register('phone')} placeholder="9205535973" className={inputClass} />
                      {errors.phone && (
                        <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#071C42] mb-1">
                        {t('contact:fields.email')}
                      </label>
                      <input type="email" {...register('email')} className={inputClass} />
                      {errors.email && (
                        <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#071C42] mb-1">
                        {t('contact:fields.organization')}
                      </label>
                      <input {...register('organization')} className={inputClass} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#071C42] mb-1">
                        {t('contact:fields.category')}
                      </label>
                      <select {...register('category')} className={inputClass}>
                        {INQUIRY_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {t(`contact:categories.${cat}`)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#071C42] mb-1">
                        {t('contact:fields.serviceSlug')}
                      </label>
                      <select {...register('serviceSlug')} className={inputClass}>
                        <option value="">-- Select Service --</option>
                        {FALLBACK_SERVICES.map((svc) => (
                          <option key={svc.slug} value={svc.slug}>
                            {svc.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#071C42] mb-1">
                        {t('contact:fields.city')}
                      </label>
                      <input {...register('city')} placeholder="Bhadrak, Odisha" className={inputClass} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#071C42] mb-1">
                      {t('contact:fields.message')} *
                    </label>
                    <textarea rows={4} {...register('message')} className={inputClass} />
                    {errors.message && (
                      <p className="text-xs text-red-600 mt-1">{errors.message.message}</p>
                    )}
                  </div>

                  {mutation.isError && (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                      {mutation.error?.message || t('common:notifications.submitError')}
                    </div>
                  )}

                  <Button type="submit" variant="accent" size="lg" className="w-full" loading={mutation.isPending}>
                    <Send className="h-4 w-4" />
                    {mutation.isPending ? t('common:actions.sending') : t('common:actions.submit')}
                  </Button>
                </form>
              )}
            </Card>
          </div>

          {/* Direct Channels & Map */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-6 bg-[#071C42] text-white">
              <h2 className="font-display text-xl font-bold mb-5">
                {t('contact:directChannels.title')}
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-[#F5C928] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-300">{t('contact:directChannels.phonesLabel')}</p>
                    <div className="flex flex-wrap gap-3 mt-0.5">
                      {phones.map((p) => (
                        <a key={p} href={`tel:${p}`} className="font-bold text-white hover:text-[#F5C928]">
                          {p}
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageCircle className="h-5 w-5 text-[#19A7A0] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-300">{t('contact:directChannels.whatsappLabel')}</p>
                    <a
                      href={`https://wa.me/${whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-1 font-semibold text-[#19A7A0] hover:underline"
                    >
                      {t('contact:directChannels.whatsappAction')} →
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#F5C928] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-300">{t('contact:directChannels.addressLabel')}</p>
                    <p className="font-medium text-white mt-0.5">{address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-[#19A7A0] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-300">{t('contact:directChannels.emailLabel')}</p>
                    {email ? (
                      <a href={`mailto:${email}`} className="font-medium text-white hover:text-[#F5C928]">
                        {email}
                      </a>
                    ) : (
                      <p className="text-xs text-slate-300 mt-0.5">
                        {t('contact:directChannels.emailUnconfirmed')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-[#F5C928] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-slate-300">{t('contact:directChannels.hoursLabel')}</p>
                    <p className="text-xs text-slate-200 mt-0.5">
                      {officeHours || t('contact:directChannels.hoursUnconfirmed')}
                    </p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 bg-white">
                <p className="text-xs font-bold uppercase tracking-wider text-[#071C42]">
                  {t('contact:mapTitle')}
                </p>
              </div>
              <iframe
                title="SAFETRUE Charampa Bhadrak Odisha Map"
                src="https://www.openstreetmap.org/export/embed.html?bbox=86.4650%2C21.0450%2C86.5250%2C21.0950&layer=mapnik&marker=21.0695%2C86.4956"
                className="w-full h-72 border-0"
                loading="lazy"
              />
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
