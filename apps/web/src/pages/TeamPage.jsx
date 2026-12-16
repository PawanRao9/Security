import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Shield, Users } from 'lucide-react';
import { Button, Card, EmptyState } from '@safetrue/ui';
import { PageHeader } from '../components/PageHeader.jsx';

const DIVISIONS = [
  {
    name: 'Physical Security Operations',
    role: 'Static Guarding, Gate Control & Field Supervision',
    description:
      'Coordinates rotational shifts, post-order compliance, and surprise site inspections across client premises.',
  },
  {
    name: 'Electronic Surveillance & Systems',
    role: 'CCTV Architecture, NVR Networks & Biometric Access',
    description:
      'Designs blind-spot-free camera layouts, structured cabling, and access control integrations.',
  },
  {
    name: 'Manpower & Workforce Coordination',
    role: 'Skilled & Unskilled Placement and KYC Screening',
    description:
      'Manages candidate verification, onboarding orientation, and rapid shift replacement continuity.',
  },
  {
    name: 'K9 Dog Squad & Risk Consultancy',
    role: 'Canine Handler Teams & Site Vulnerability Audits',
    description:
      'Delivers specialized perimeter deterrence, event sweeping, and security SOP consultancy.',
  },
];

export function TeamPage() {
  const { t } = useTranslation('common');
  const { siteConfig } = useOutletContext() || {};
  const teamMembers = siteConfig?.teamMembers || [];

  return (
    <div>
      <PageHeader
        eyebrow="Operational Leadership"
        title={t('nav.team')}
        subtitle="Structured operational divisions supporting SAFETRUE Security & Consultancy Pvt. Ltd. deployments across Odisha."
        breadcrumbs={[{ label: t('nav.team') }]}
      />

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#071C42] mb-6">
            Core Operational Divisions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {DIVISIONS.map((div) => (
              <Card key={div.name} hover className="p-6">
                <div className="h-11 w-11 rounded-xl bg-[#071C42] text-[#F5C928] flex items-center justify-center mb-4">
                  <Shield className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#071C42]">{div.name}</h3>
                <p className="text-xs font-semibold text-[#19A7A0] mt-1">{div.role}</p>
                <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">{div.description}</p>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#071C42] mb-6">
            Leadership &amp; Key Personnel
          </h2>
          {teamMembers.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {teamMembers.map((member, idx) => (
                <Card key={idx} className="p-6">
                  <div className="h-12 w-12 rounded-full bg-[#123D78] text-white font-bold flex items-center justify-center mb-4">
                    {member.name?.slice(0, 2).toUpperCase()}
                  </div>
                  <h3 className="text-base font-bold text-[#071C42]">{member.name}</h3>
                  <p className="text-xs font-semibold text-[#19A7A0] mt-0.5">{member.designation}</p>
                  {member.department && (
                    <p className="text-xs text-slate-500 mt-0.5">{member.department}</p>
                  )}
                  {member.bio && <p className="text-sm text-slate-600 mt-3">{member.bio}</p>}
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="Leadership Profiles Published via Admin Portal"
              description="Verified leadership and field officer profiles can be published by authorized administrators. Looking to join our operational team?"
              action={
                <Link to="/careers">
                  <Button variant="primary" size="sm">
                    Explore Careers at SAFETRUE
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
