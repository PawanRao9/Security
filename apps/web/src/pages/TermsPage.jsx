import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@safetrue/ui';
import { PageHeader } from '../components/PageHeader.jsx';

export function TermsPage() {
  const { t, i18n } = useTranslation('common');

  return (
    <div>
      <PageHeader
        eyebrow="Legal & Compliance"
        title={t('footer.terms')}
        subtitle="Terms governing use of the SAFETRUE Security & Consultancy Pvt. Ltd. digital platform"
        breadcrumbs={[{ label: t('footer.terms') }]}
      />
      <section className="py-14 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {i18n.language !== 'en' && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 text-xs sm:text-sm text-amber-900">
            {t('legal.reviewNotice')}
          </div>
        )}
        <Card className="p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">1. Platform Purpose &amp; Quotations</h2>
            <p>
              This website provides service information and inquiry intake for SAFETRUE Security &amp;
              Consultancy Pvt. Ltd. Online quotation requests represent preliminary inquiries and do not
              constitute a binding service contract until a written agreement and post-order schedule are
              executed by both parties.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">2. Service Deployment Scope</h2>
            <p>
              Guard deployment, CCTV installation, manpower supply, K9 units, and advanced security systems are
              governed by mutually signed Master Service Agreements, site safety standards, and applicable
              statutory regulations in Odisha and India.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">3. Acceptable Use</h2>
            <p>
              Users agree to submit accurate contact and recruitment details and refrain from automated abuse,
              unauthorized access attempts, or misrepresentation on this platform.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">4. Jurisdiction</h2>
            <p>
              Disputes arising from services coordinated through our Charampa, Bhadrak office are subject to
              applicable Indian law and competent courts having jurisdiction in Bhadrak, Odisha.
            </p>
          </section>
        </Card>
      </section>
    </div>
  );
}
