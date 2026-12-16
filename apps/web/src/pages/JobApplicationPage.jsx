import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';
import { jobApplicationSchema } from '@safetrue/validation';
import { Button, Card, useToastStore } from '@safetrue/ui';
import { publicApi } from '../services/api.js';
import { PageHeader } from '../components/PageHeader.jsx';

export function JobApplicationPage() {
  const { jobCode } = useParams();
  const { t } = useTranslation('common');
  const addToast = useToastStore((s) => s.addToast);
  const [submittedRef, setSubmittedRef] = useState(null);

  const { data: jobs = [] } = useQuery({
    queryKey: ['careers'],
    queryFn: publicApi.getCareers,
  });

  const selectedJob = jobs.find((j) => j.code === jobCode) || jobs[0];

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(jobApplicationSchema),
    defaultValues: {
      positionId: selectedJob?.code || 'ST-SEC-01',
      positionTitle: selectedJob?.title || 'Security Guard (Day / Night Shift)',
      experienceYears: 0,
      hasPoliceVerification: false,
    },
  });

  useEffect(() => {
    if (selectedJob) {
      setValue('positionId', selectedJob.code);
      setValue('positionTitle', selectedJob.title);
    }
  }, [selectedJob, setValue]);

  const mutation = useMutation({
    mutationFn: (payload) => publicApi.submitJobApplication(payload),
    onSuccess: (res) => {
      setSubmittedRef(res?.referenceCode || 'SUBMITTED');
      addToast({
        variant: 'success',
        title: `Application ${res?.referenceCode || ''}`,
        message: t('notifications.applicationSubmitted'),
      });
      reset();
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: t('states.errorTitle'),
        message: err.message || t('notifications.submitError'),
      });
    },
  });

  const inputClass =
    'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#071C42] focus:outline-none focus:ring-2 focus:ring-[#19A7A0]/50 focus:border-[#19A7A0]';

  return (
    <div>
      <PageHeader
        eyebrow="Careers at SAFETRUE"
        title="Job Application"
        subtitle="Apply for security, supervisory, CCTV technical, or manpower roles with SAFETRUE Security & Consultancy Pvt. Ltd."
        breadcrumbs={[
          { label: t('nav.careers'), to: '/careers' },
          { label: 'Apply' },
        ]}
      />

      <section className="py-14 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {submittedRef ? (
          <Card className="p-8 text-center space-y-4">
            <CheckCircle2 className="h-12 w-12 text-[#19A7A0] mx-auto" />
            <h2 className="font-display text-2xl font-bold text-[#071C42]">
              Application Received
            </h2>
            <p className="text-sm text-slate-600">
              Your application reference code is{' '}
              <span className="font-bold text-[#071C42]">{submittedRef}</span>. Our recruitment team in
              Charampa, Bhadrak will review your profile and contact you.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Button variant="outline" onClick={() => setSubmittedRef(null)}>
                Submit Another Application
              </Button>
              <Link to="/careers">
                <Button variant="primary">Back to Open Positions</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <Card className="p-6 sm:p-8">
            <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#071C42] mb-1">
                  Position Applying For *
                </label>
                <select
                  value={selectedJob?.code || ''}
                  onChange={(e) => {
                    const chosen = jobs.find((j) => j.code === e.target.value);
                    if (chosen) {
                      setValue('positionId', chosen.code);
                      setValue('positionTitle', chosen.title);
                    }
                  }}
                  className={inputClass}
                >
                  {jobs.map((j) => (
                    <option key={j.code} value={j.code}>
                      {j.title} ({j.code})
                    </option>
                  ))}
                </select>
                <input type="hidden" {...register('positionId')} />
                <input type="hidden" {...register('positionTitle')} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#071C42] mb-1">Full Name *</label>
                  <input {...register('fullName')} className={inputClass} />
                  {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#071C42] mb-1">
                    Mobile Number (10 digits) *
                  </label>
                  <input {...register('phone')} className={inputClass} />
                  {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#071C42] mb-1">City / District *</label>
                  <input {...register('city')} placeholder="Bhadrak" className={inputClass} />
                  {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#071C42] mb-1">
                    Experience (Years) *
                  </label>
                  <input type="number" min="0" step="0.5" {...register('experienceYears')} className={inputClass} />
                  {errors.experienceYears && (
                    <p className="text-xs text-red-600 mt-1">{errors.experienceYears.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#071C42] mb-1">Email (Optional)</label>
                  <input type="email" {...register('email')} className={inputClass} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#071C42] mb-1">
                    Education / Training *
                  </label>
                  <input {...register('qualifications')} placeholder="10th / 12th / ITI / Security Training" className={inputClass} />
                  {errors.qualifications && (
                    <p className="text-xs text-red-600 mt-1">{errors.qualifications.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#071C42] mb-1">
                    Previous Employer (Optional)
                  </label>
                  <input {...register('previousEmployer')} className={inputClass} />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[#071C42] cursor-pointer">
                <input type="checkbox" {...register('hasPoliceVerification')} className="h-4 w-4 rounded" />
                <span>I hold or can provide documents for police &amp; address verification</span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#071C42] mb-1">Additional Notes</label>
                <textarea rows={3} {...register('coverNote')} className={inputClass} />
              </div>

              <Button type="submit" variant="accent" size="lg" className="w-full" loading={mutation.isPending}>
                {mutation.isPending ? t('actions.sending') : t('actions.submit')}
              </Button>
            </form>
          </Card>
        )}
      </section>
    </div>
  );
}
