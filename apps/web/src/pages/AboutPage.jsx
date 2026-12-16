import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Compass, Eye, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Button, Card, EmptyState } from '@safetrue/ui';
import { PageHeader } from '../components/PageHeader.jsx';

export function AboutPage() {
  const { t } = useTranslation('common');
  const { siteConfig } = useOutletContext() || {};
  const registrations = siteConfig?.registrations || [];

  return (
    <div>
      <PageHeader
        eyebrow="SAFETRUE Security & Consultancy Pvt. Ltd."
        title={t('nav.about')}
        subtitle="Your Trust, Our Responsibility — delivering disciplined physical protection, electronic surveillance, and verified workforce solutions from Charampa, Bhadrak, Odisha."
        breadcrumbs={[{ label: t('nav.about') }]}
      />

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42]">
              Built for Modern Institutional & Enterprise Security
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              SAFETRUE Security &amp; Consultancy Pvt. Ltd. is headquartered in Charampa, Bhadrak, Odisha (756101).
              We partner with residential communities, schools, colleges, hospitals, corporate offices, hotels,
              industrial plants, and event organizers to deliver dependable security guards, CCTV surveillance,
              skilled and unskilled manpower, K9 dog squad units, and advanced access-control solutions.
            </p>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Our consultancy-first model ensures we assess real site vulnerabilities before mobilizing personnel
              or installing surveillance hardware—resulting in measurable accountability and peace of mind.
            </p>
          </div>
          <div className="lg:col-span-6">
            <img
              src="/images/about-command.svg"
              alt="SAFETRUE Operations & Risk Consultancy"
              className="rounded-2xl border border-slate-200 shadow-lg w-full"
            />
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#F7FAFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6">
            <Compass className="h-7 w-7 text-[#19A7A0] mb-3" />
            <h3 className="text-lg font-bold text-[#071C42] mb-2">Our Mission</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              To safeguard lives, facilities, and operations through vetted personnel, disciplined field supervision,
              and modern surveillance systems delivered with integrity.
            </p>
          </Card>

          <Card className="p-6">
            <Eye className="h-7 w-7 text-[#F5C928] mb-3" />
            <h3 className="text-lg font-bold text-[#071C42] mb-2">Our Vision</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              To be Odisha&apos;s most trusted integrated security and workforce consultancy partner, recognized for
              ethical practices, responsiveness, and smart-site safety.
            </p>
          </Card>

          <Card className="p-6">
            <HeartHandshake className="h-7 w-7 text-[#123D78] mb-3" />
            <h3 className="text-lg font-bold text-[#071C42] mb-2">Core Values</h3>
            <ul className="space-y-1.5 text-sm text-slate-600">
              {['Vigilance & Discipline', 'Client Accountability', 'Transparent Consultancy', 'Workforce Welfare'].map(
                (v) => (
                  <li key={v} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#19A7A0]" />
                    <span>{v}</span>
                  </li>
                )
              )}
            </ul>
          </Card>
        </div>
      </section>

      <section className="py-16 bg-white border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-extrabold text-[#071C42] mb-4">
            Operational Approach &amp; Verified Credentials
          </h2>
          <p className="text-slate-600 max-w-3xl text-sm sm:text-base mb-8">
            Every engagement includes documented post orders, shift handover logs, supervisory checks, and a
            direct escalation channel. Verified corporate registration numbers and statutory credentials are
            published below once confirmed in the Admin Portal.
          </p>

          {registrations.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {registrations.map((reg, idx) => (
                <Card key={idx} className="p-5 flex items-start gap-3">
                  <ShieldCheck className="h-5 w-5 text-[#19A7A0] mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">{reg.label}</p>
                    <p className="text-base font-bold text-[#071C42]">{reg.value}</p>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" />}
              title="Verified Credentials Managed via Admin Portal"
              description="SAFETRUE never displays unverified registration IDs. Statutory licenses and registration details can be published by authorized administrators or shared directly during client onboarding."
              action={
                <Link to="/contact">
                  <Button variant="primary" size="sm">
                    Contact Operations Desk
                  </Button>
                </Link>
              }
            />
          )}
        </div>
      </section>
    </div>
  );
}
