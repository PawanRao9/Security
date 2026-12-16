import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Briefcase, CheckCircle2, MapPin, ArrowRight } from 'lucide-react';
import { Button, Card, SkeletonCard } from '@safetrue/ui';
import { publicApi } from '../services/api.js';
import { PageHeader } from '../components/PageHeader.jsx';

export function CareersPage() {
  const { t } = useTranslation('common');
  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['careers'],
    queryFn: publicApi.getCareers,
  });

  return (
    <div>
      <PageHeader
        eyebrow="Join SAFETRUE"
        title={t('nav.careers')}
        subtitle="Build a disciplined career in physical security operations, CCTV engineering, supervision, and facility manpower."
        breadcrumbs={[{ label: t('nav.careers') }]}
      />

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {jobs.map((job) => (
              <Card key={job.code} hover className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#071C42] text-[#F5C928]">
                      {job.code}
                    </span>
                    <span className="text-xs font-medium text-[#19A7A0]">{job.employmentType}</span>
                  </div>
                  <h2 className="text-xl font-bold text-[#071C42]">{job.title}</h2>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-500 mt-2 mb-4">
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5" /> {job.department}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {job.location}
                    </span>
                    <span>Experience: {job.experience}</span>
                  </div>
                  <p className="text-sm text-slate-600 mb-4">{job.summary}</p>
                  <ul className="space-y-1.5 text-xs text-slate-700 mb-6">
                    {job.requirements?.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#19A7A0] shrink-0" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link to={`/careers/apply/${job.code}`}>
                  <Button variant="accent" className="w-full">
                    {t('actions.applyNow')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
