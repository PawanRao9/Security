import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Building2, CheckCircle2, Phone, ShieldCheck } from 'lucide-react';
import { Button, Card, EmptyState, SkeletonCard } from '@safetrue/ui';
import { publicApi } from '../services/api.js';
import { PageHeader } from '../components/PageHeader.jsx';

export function ServiceDetailPage() {
  const { slug } = useParams();
  const { t } = useTranslation(['services', 'common']);

  const { data: service, isLoading } = useQuery({
    queryKey: ['service', slug],
    queryFn: () => publicApi.getServiceBySlug(slug),
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <SkeletonCard />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20">
        <EmptyState
          title="Service Not Found"
          description="The requested service could not be located."
          action={
            <Link to="/services">
              <Button variant="primary">Back to Services</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const title = t(`services:items.${service.slug}.title`, { defaultValue: service.title });
  const description = t(`services:items.${service.slug}.description`, { defaultValue: service.description });
  const features = t(`services:items.${service.slug}.features`, {
    returnObjects: true,
    defaultValue: service.features,
  });
  const benefits = t(`services:items.${service.slug}.benefits`, {
    returnObjects: true,
    defaultValue: service.benefits,
  });

  return (
    <div>
      <PageHeader
        eyebrow={service.category}
        title={title}
        subtitle={t(`services:items.${service.slug}.shortDescription`, {
          defaultValue: service.shortDescription,
        })}
        breadcrumbs={[
          { label: t('common:nav.services'), to: '/services' },
          { label: title },
        ]}
      />

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-8">
            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-[#071C42]">
              <img src={service.image} alt={title} className="w-full max-h-[420px] object-cover" />
            </div>

            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#071C42] mb-3">
                Service Overview
              </h2>
              <p className="text-slate-700 leading-relaxed">{description}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6">
                <h3 className="text-lg font-bold text-[#071C42] mb-4 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#19A7A0]" />
                  {t('services:featuresTitle')}
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {Array.isArray(features) &&
                    features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#19A7A0] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                </ul>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-bold text-[#071C42] mb-4 flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-[#F5C928]" />
                  {t('services:benefitsTitle')}
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {Array.isArray(benefits) &&
                    benefits.map((ben, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#123D78] shrink-0 mt-0.5" />
                        <span>{ben}</span>
                      </li>
                    ))}
                </ul>
              </Card>
            </div>

            <Card className="p-6">
              <h3 className="text-lg font-bold text-[#071C42] mb-3">{t('services:industriesTitle')}</h3>
              <div className="flex flex-wrap gap-2">
                {service.industriesServed.map((ind) => (
                  <span
                    key={ind}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F7FAFF] text-[#123D78] border border-slate-200"
                  >
                    {ind}
                  </span>
                ))}
              </div>
            </Card>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <Card className="p-6 bg-[#071C42] text-white border-[#19A7A0]/30 sticky top-28">
              <h3 className="font-display text-xl font-bold text-white mb-2">
                Deploy {title}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                Request a site-specific security assessment and transparent quotation from our Bhadrak operations desk.
              </p>
              <div className="space-y-3">
                <Link to={`/contact?service=${encodeURIComponent(service.slug)}&category=quotation`} className="block">
                  <Button variant="accent" className="w-full">
                    {t('services:quoteCta')}
                  </Button>
                </Link>
                <Link to={`/contact?service=${service.slug}&category=general`} className="block">
                  <Button
                    variant="outline"
                    className="w-full bg-white/10 text-white border-white/25 hover:bg-white hover:text-[#071C42]"
                  >
                    {t('services:inquireCta')}
                  </Button>
                </Link>
                <a href="tel:9205535973" className="block">
                  <Button variant="teal" className="w-full">
                    <Phone className="h-4 w-4" />
                    Call 9205535973
                  </Button>
                </a>
              </div>

              <div className="mt-6 pt-5 border-t border-white/15">
                <Link
                  to="/services"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5C928] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  All Security Services
                </Link>
              </div>
            </Card>
          </aside>
        </div>
      </section>
    </div>
  );
}
