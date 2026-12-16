import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Quote, ShieldCheck } from 'lucide-react';
import { Button, Card, EmptyState } from '@safetrue/ui';
import { PageHeader } from '../components/PageHeader.jsx';

export function TestimonialsPage() {
  const { t } = useTranslation(['common', 'home']);
  const { siteConfig } = useOutletContext() || {};
  const testimonials = (siteConfig?.testimonials || []).filter((item) => item.verified !== false);

  return (
    <div>
      <PageHeader
        eyebrow="Verified Client Feedback"
        title={t('common:nav.testimonials')}
        subtitle="SAFETRUE publishes only genuine, client-consented testimonials managed by verified administrators."
        breadcrumbs={[{ label: t('common:nav.testimonials') }]}
      />

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {testimonials.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((item, idx) => (
              <Card key={idx} className="p-6 flex flex-col justify-between">
                <div>
                  <Quote className="h-7 w-7 text-[#F5C928] mb-3" />
                  <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <p className="text-sm font-bold text-[#071C42]">{item.clientName}</p>
                  <p className="text-xs text-slate-500">
                    {[item.role, item.organization].filter(Boolean).join(' • ')}
                  </p>
                  {item.serviceName && (
                    <span className="inline-block mt-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7FAFF] text-[#123D78] border border-slate-200">
                      {item.serviceName}
                    </span>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<ShieldCheck className="h-6 w-6" />}
            title={t('home:testimonials.emptyTitle')}
            description={t('home:testimonials.emptyBody')}
            action={
              <Link to="/contact?category=general">
                <Button variant="primary">{t('home:testimonials.requestReference')}</Button>
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
