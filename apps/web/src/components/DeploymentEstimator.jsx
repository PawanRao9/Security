import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Clock, ShieldCheck, Users } from 'lucide-react';
import { Button, Card } from '@safetrue/ui';

const ESTIMATOR_SERVICES = [
  { slug: 'security-guard-services', label: 'Security Guard Services', unitLabel: 'Security Guards', baseRate: 14500 },
  { slug: 'cctv-installation-surveillance', label: 'CCTV Installation & Surveillance', unitLabel: 'HD/IP Cameras', baseRate: 4200 },
  { slug: 'manpower-supply', label: 'Skilled & Unskilled Manpower', unitLabel: 'Staff Members', baseRate: 13000 },
  { slug: 'dog-squad-services', label: 'Dog Squad (K9) Services', unitLabel: 'K9 Handler Teams', baseRate: 28000 },
  { slug: 'advanced-security-solutions', label: 'Advanced Security Solutions', unitLabel: 'Access Control Zones', baseRate: 18500 },
];

const SHIFTS = [
  { id: 'day', label: 'Day Shift (8–12 hrs)', multiplier: 1 },
  { id: 'night', label: 'Night Shift (8–12 hrs)', multiplier: 1.1 },
  { id: '24x7', label: '24x7 Rotational Coverage', multiplier: 2.2 },
];

export function DeploymentEstimator() {
  const [serviceSlug, setServiceSlug] = useState('security-guard-services');
  const [units, setUnits] = useState(4);
  const [shiftId, setShiftId] = useState('24x7');

  const estimate = useMemo(() => {
    const svc = ESTIMATOR_SERVICES.find((s) => s.slug === serviceSlug) || ESTIMATOR_SERVICES[0];
    const shift = SHIFTS.find((s) => s.id === shiftId) || SHIFTS[2];
    const isOneTimeHardware = serviceSlug === 'cctv-installation-surveillance' || serviceSlug === 'advanced-security-solutions';
    const raw = svc.baseRate * units * (isOneTimeHardware ? 1 : shift.multiplier);
    const min = Math.round((raw * 0.9) / 500) * 500;
    const max = Math.round((raw * 1.12) / 500) * 500;
    return {
      svc,
      shift,
      isOneTimeHardware,
      min,
      max,
    };
  }, [serviceSlug, units, shiftId]);

  const notesParam = encodeURIComponent(
    `Estimated Plan: ${estimate.svc.label} | ${units} ${estimate.svc.unitLabel} | ${estimate.shift.label} (Indicative: ₹${estimate.min.toLocaleString('en-IN')} – ₹${estimate.max.toLocaleString('en-IN')})`
  );

  return (
    <Card className="p-6 sm:p-8 bg-gradient-to-br from-white via-[#F7FAFF] to-[#EEF6FF] border-[#123D78]/15 shadow-lg">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#071C42] text-[#F5C928] text-xs font-semibold">
            <Calculator className="h-3.5 w-3.5" />
            <span>Interactive Deployment &amp; Budget Estimator</span>
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42]">
            Plan Your Security Coverage in Seconds
          </h3>
          <p className="text-sm text-slate-600">
            Select your service, required strength, and shift coverage to get an indicative deployment scope and pre-fill your quotation request.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#071C42] mb-1.5">Service Division</label>
              <select
                value={serviceSlug}
                onChange={(e) => setServiceSlug(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#071C42] focus:outline-none focus:ring-2 focus:ring-[#19A7A0]/50"
              >
                {ESTIMATOR_SERVICES.map((svc) => (
                  <option key={svc.slug} value={svc.slug}>
                    {svc.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071C42] mb-1.5">Shift Coverage</label>
              <select
                value={shiftId}
                onChange={(e) => setShiftId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#071C42] focus:outline-none focus:ring-2 focus:ring-[#19A7A0]/50"
              >
                {SHIFTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#071C42] mb-1.5">
              <span>{estimate.svc.unitLabel}</span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#19A7A0]/15 text-[#0F766E] font-bold">
                {units} {units === 1 ? 'Unit' : 'Units'}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="30"
              value={units}
              onChange={(e) => setUnits(Number(e.target.value))}
              className="w-full accent-[#19A7A0] cursor-pointer"
            />
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-[#071C42] text-white p-6 space-y-4 border border-[#F5C928]/30 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#F5C928]">
                {estimate.isOneTimeHardware ? 'Indicative Project Estimate' : 'Indicative Monthly Estimate'}
              </span>
              <ShieldCheck className="h-5 w-5 text-[#19A7A0]" />
            </div>

            <div className="text-2xl sm:text-3xl font-extrabold font-display text-white">
              ₹{estimate.min.toLocaleString('en-IN')} – ₹{estimate.max.toLocaleString('en-IN')}
            </div>

            <div className="space-y-2 text-xs text-slate-300 border-t border-white/10 pt-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#F5C928]" />
                <span>{units} × {estimate.svc.unitLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#19A7A0]" />
                <span>{estimate.shift.label}</span>
              </div>
            </div>

            <Link
              to={`/contact?service=${encodeURIComponent(serviceSlug)}&category=quotation&notes=${notesParam}`}
              className="block pt-1"
            >
              <Button variant="accent" className="w-full">
                Request Quote for This Plan
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
