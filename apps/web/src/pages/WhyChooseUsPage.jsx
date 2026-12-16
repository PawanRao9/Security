import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ClipboardCheck, Cpu, ShieldCheck, Users } from 'lucide-react';
import { Button, Card } from '@safetrue/ui';
import { PageHeader } from '../components/PageHeader.jsx';

const PILLARS = [
  {
    icon: Users,
    title: 'Vetted & Trained Workforce',
    description:
      'Structured identity, address, and reference verification prior to site placement, backed by clear post orders and uniform discipline.',
  },
  {
    icon: ClipboardCheck,
    title: 'Active Supervisory Audits',
    description:
      'Dedicated field supervision ensures shift attendance integrity, visitor-register accuracy, and rapid replacement coverage when needed.',
  },
  {
    icon: Cpu,
    title: 'Physical + Digital Synergy',
    description:
      'We bridge on-ground guards with IP CCTV networks, biometric access gates, and centralized escalation workflows.',
  },
  {
    icon: ShieldCheck,
    title: 'Consultancy-First Deployment',
    description:
      'Before recommending manpower headcount or camera placements, our team maps your site risks and blind spots.',
  },
];

export function WhyChooseUsPage() {
  const { t } = useTranslation('common');

  return (
    <div>
      <PageHeader
        eyebrow="The SAFETRUE Advantage"
        title={t('nav.whyUs')}
        subtitle="Why institutions, industries, and residential communities trust SAFETRUE Security & Consultancy Pvt. Ltd."
        breadcrumbs={[{ label: t('nav.whyUs') }]}
      />

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} hover className="p-7 flex gap-5">
                <div className="h-12 w-12 rounded-2xl bg-[#071C42] text-[#F5C928] flex items-center justify-center shrink-0">
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#071C42] mb-2">{item.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="p-8 bg-gradient-to-r from-[#071C42] to-[#123D78] text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-2xl font-extrabold">Schedule a Security Risk Assessment</h3>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-200">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#19A7A0]" /> Transparent manpower &amp; CCTV proposal
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#19A7A0]" /> Direct Bhadrak operations support (9205535973 / 8260543220)
              </li>
            </ul>
          </div>
          <Link to="/contact?category=quotation">
            <Button variant="accent" size="lg">
              {t('nav.requestQuote')}
            </Button>
          </Link>
        </Card>
      </section>
    </div>
  );
}
