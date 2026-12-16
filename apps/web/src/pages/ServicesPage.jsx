import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { EmptyState, Filters, SearchBar, ServiceCard, SkeletonCard } from '@safetrue/ui';
import { publicApi } from '../services/api.js';
import { PageHeader } from '../components/PageHeader.jsx';

export function ServicesPage() {
  const { t } = useTranslation(['services', 'common']);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const { data: services = [], isLoading } = useQuery({
    queryKey: ['services'],
    queryFn: publicApi.getServices,
  });

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return [
      { value: 'all', label: t('services:filterAll') },
      ...unique.map((cat) => ({ value: cat, label: cat })),
    ];
  }, [services, t]);

  const filtered = useMemo(() => {
    return services.filter((svc) => {
      const matchesCat = category === 'all' || svc.category === category;
      const q = search.trim().toLowerCase();
      if (!q) return matchesCat;
      const localizedTitle = t(`services:items.${svc.slug}.title`, { defaultValue: svc.title }).toLowerCase();
      const localizedDesc = t(`services:items.${svc.slug}.shortDescription`, {
        defaultValue: svc.shortDescription,
      }).toLowerCase();
      return (
        matchesCat &&
        (localizedTitle.includes(q) ||
          localizedDesc.includes(q) ||
          svc.industriesServed.some((ind) => ind.toLowerCase().includes(q)))
      );
    });
  }, [services, category, search, t]);

  return (
    <div>
      <PageHeader
        eyebrow="SAFETRUE Service Divisions"
        title={t('services:pageTitle')}
        subtitle={t('services:pageSubtitle')}
        breadcrumbs={[{ label: t('common:nav.services') }]}
      />

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <Filters options={categories} activeValue={category} onChange={setCategory} />
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={t('services:searchPlaceholder')}
            className="w-full lg:w-80"
          />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={t('common:states.emptyTitle')}
            description="Try clearing your search or selecting All Services."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((svc) => (
              <ServiceCard
                key={svc.slug}
                service={svc}
                title={t(`services:items.${svc.slug}.title`, { defaultValue: svc.title })}
                shortDescription={t(`services:items.${svc.slug}.shortDescription`, {
                  defaultValue: svc.shortDescription,
                })}
                features={t(`services:items.${svc.slug}.features`, {
                  returnObjects: true,
                  defaultValue: svc.features,
                })}
                learnMoreLabel={t('common:actions.viewDetails')}
                quoteLabel={t('common:nav.requestQuote')}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
