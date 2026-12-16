import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Building2, ArrowRight } from 'lucide-react';
import { Button, Card } from '@safetrue/ui';
import { publicApi } from '../services/api.js';
import { PageHeader } from '../components/PageHeader.jsx';

export function IndustriesPage() {
  const { t } = useTranslation('common');

  const { data: industries = [] } = useQuery({
    queryKey: ['industries'],
    queryFn: publicApi.getIndustries,
  });

  return (
    <div>
      <PageHeader
        eyebrow="Sector-Specific Protection"
        title={t('nav.industries')}
        subtitle="Tailored guarding protocols, electronic surveillance, and verified manpower for institutions, enterprises, and public spaces."
        breadcrumbs={[{ label: t('nav.industries') }]}
      />

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {industries.map((ind) => (
            <Card key={ind.slug} hover className="p-6 flex flex-col justify-between">
              <div>
                <div className="h-11 w-11 rounded-xl bg-[#071C42] text-[#F5C928] flex items-center justify-center mb-4">
                  <Building2 className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-[#071C42] mb-2">{ind.name}</h2>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">{ind.summary}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {ind.recommendedServices?.map((slug) => (
                    <Link
                      key={slug}
                      to={`/services/${slug}`}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F7FAFF] text-[#123D78] border border-slate-200 hover:border-[#19A7A0]"
                    >
                      {slug.replace(/-/g, ' ')}
                    </Link>
                  ))}
                </div>
                <Link
                  to={`/contact?service=${encodeURIComponent(ind.recommendedServices?.[0] || 'security-guard-services')}&category=quotation&industry=${encodeURIComponent(ind.name)}`}
                  className="block"
                >
                  <Button variant="accent" size="sm" className="w-full">
                    Request Sector Quote
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
