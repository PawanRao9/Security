import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@safetrue/ui';
import { PageHeader } from '../components/PageHeader.jsx';

export function PrivacyPolicyPage() {
  const { t, i18n } = useTranslation('common');

  return (
    <div>
      <PageHeader
        eyebrow="Legal & Compliance"
        title={t('footer.privacy')}
        subtitle="SAFETRUE Security & Consultancy Pvt. Ltd. — Data Handling & Confidentiality Policy"
        breadcrumbs={[{ label: t('footer.privacy') }]}
      />
      <section className="py-14 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {i18n.language !== 'en' && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 text-xs sm:text-sm text-amber-900">
            {t('legal.reviewNotice')}
          </div>
        )}
        <Card className="p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">1. Information We Collect</h2>
            <p>
              When you submit a contact inquiry, quotation request, or job application through this platform,
              SAFETRUE Security &amp; Consultancy Pvt. Ltd. collects the details you voluntarily provide—such as
              your name, phone number, optional email address, organization name, site city, and inquiry notes.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">2. Purpose of Processing</h2>
            <p>
              Submitted data is used strictly to respond to security or manpower consultancy inquiries, schedule
              site assessments, prepare quotations, evaluate employment applications, and maintain internal
              service records.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">3. Confidentiality &amp; Storage</h2>
            <p>
              We do not sell or lease personal inquiry records to third parties. Access to inquiry, booking, and
              recruitment records is restricted to authorized SAFETRUE personnel.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">4. Contact for Privacy Requests</h2>
            <p>
              To request updates or deletion of your submitted inquiry records, contact our Charampa, Bhadrak
              office at 9205535973 or 8260543220.
            </p>
          </section>
        </Card>
      </section>
    </div>
  );
}
