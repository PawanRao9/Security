import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@safetrue/ui';
import { PageHeader } from '../components/PageHeader.jsx';

export function RefundPolicyPage() {
  const { t, i18n } = useTranslation('common');

  return (
    <div>
      <PageHeader
        eyebrow="Legal & Compliance"
        title={t('footer.refund')}
        subtitle="Cancellation, rescheduling, and billing adjustment guidelines"
        breadcrumbs={[{ label: t('footer.refund') }]}
      />
      <section className="py-14 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {i18n.language !== 'en' && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 text-xs sm:text-sm text-amber-900">
            {t('legal.reviewNotice')}
          </div>
        )}
        <Card className="p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">1. Consultancy &amp; Booking Cancellations</h2>
            <p>
              Requests to reschedule or cancel confirmed deployments or site surveys should be communicated in
              writing or by direct phone call (9205535973 / 8260543220) prior to mobilization.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">2. Ongoing Service Contracts</h2>
            <p>
              Termination notice periods, pro-rata billing for completed guard or manpower shifts, and CCTV
              hardware installation milestones follow the terms specified in each client&apos;s signed service
              agreement.
            </p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-[#071C42] mb-2">3. Refund Processing</h2>
            <p>
              Where an advance payment qualifies for a refund under a written service agreement, approved
              adjustments are processed to the original payment source within a commercially reasonable banking
              window after reconciliation.
            </p>
          </section>
        </Card>
      </section>
    </div>
  );
}
