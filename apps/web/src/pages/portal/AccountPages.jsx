import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { addressSchema, preferencesSchema, profileUpdateSchema } from '@safetrue/validation';
import { Button, Card, ConfirmDialog, EmptyState, useToastStore } from '@safetrue/ui';
import { portalApi } from '../../services/portalApi.js';
import { useAuthStore } from '../../stores/useAuthStore.js';

export function MyProfilePage() {
  const { t } = useTranslation('portal');
  const { data: profile } = useQuery({ queryKey: ['my-profile'], queryFn: portalApi.getProfile });

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.profile')}</h1>
        <Link to="/portal/profile/edit">
          <Button variant="accent" size="sm">
            {t('nav.editProfile')}
          </Button>
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-xs text-slate-500">Full Name</p>
          <p className="font-semibold text-[#071C42]">{profile?.fullName || '-'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Email</p>
          <p className="font-semibold text-[#071C42]">{profile?.email || '-'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Phone</p>
          <p className="font-semibold text-[#071C42]">{profile?.phone || '-'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Organization</p>
          <p className="font-semibold text-[#071C42]">{profile?.organization || '-'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">GSTIN</p>
          <p className="font-semibold text-[#071C42]">{profile?.gstin || '-'}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Preferred Language</p>
          <p className="font-semibold text-[#071C42] uppercase">{profile?.preferredLanguage || 'en'}</p>
        </div>
      </div>
    </Card>
  );
}

export function EditProfilePage() {
  const { t, i18n } = useTranslation('portal');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const { data: profile } = useQuery({ queryKey: ['my-profile'], queryFn: portalApi.getProfile });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(profileUpdateSchema) });

  useEffect(() => {
    if (profile) reset(profile);
  }, [profile, reset]);

  const mutation = useMutation({
    mutationFn: portalApi.updateProfile,
    onSuccess: (updated) => {
      if (updated?.preferredLanguage) i18n.changeLanguage(updated.preferredLanguage);
      qc.invalidateQueries({ queryKey: ['my-profile'] });
      addToast({ variant: 'success', title: 'Saved', message: 'Profile updated successfully.' });
      navigate('/portal/profile');
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const inputClass = 'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm';

  return (
    <Card className="p-6 space-y-5">
      <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.editProfile')}</h1>
      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4 max-w-xl">
        <div>
          <label className="block text-xs font-semibold text-[#071C42] mb-1">Full Name *</label>
          <input {...register('fullName')} className={inputClass} />
          {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>}
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#071C42] mb-1">Mobile Number</label>
          <input {...register('phone')} className={inputClass} />
          {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#071C42] mb-1">Organization</label>
          <input {...register('organization')} className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#071C42] mb-1">GSTIN (Optional)</label>
          <input {...register('gstin')} className={inputClass} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#071C42] mb-1">Preferred Language</label>
          <select {...register('preferredLanguage')} className={inputClass}>
            <option value="en">English</option>
            <option value="or">ଓଡ଼ିଆ (Odia)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>
        <Button type="submit" variant="accent" loading={mutation.isPending}>
          Save Changes
        </Button>
      </form>
    </Card>
  );
}

export function MyAddressesPage() {
  const { t } = useTranslation('portal');
  const qc = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const { data: addresses = [] } = useQuery({ queryKey: ['my-addresses'], queryFn: portalApi.getAddresses });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: { state: 'Odisha', isDefault: false },
  });

  const createMutation = useMutation({
    mutationFn: portalApi.createAddress,
    onSuccess: () => {
      reset({ state: 'Odisha', isDefault: false });
      qc.invalidateQueries({ queryKey: ['my-addresses'] });
      addToast({ variant: 'success', title: 'Address Added' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const deleteMutation = useMutation({
    mutationFn: portalApi.deleteAddress,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-addresses'] }),
  });

  const inputClass = 'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.addresses')}</h1>
        {addresses.length === 0 ? (
          <EmptyState title="No saved addresses" description="Add your site or billing addresses below." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div key={addr._id} className="p-4 rounded-xl border border-slate-200 bg-[#F7FAFF] flex justify-between gap-3">
                <div className="text-xs space-y-1">
                  <p className="font-bold text-[#071C42] text-sm">
                    {addr.label}{' '}
                    {addr.isDefault && (
                      <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full bg-[#19A7A0] text-white">
                        Default
                      </span>
                    )}
                  </p>
                  <p className="text-slate-600">{addr.line1}</p>
                  <p className="text-slate-600">
                    {addr.city}, {addr.state} — {addr.postalCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(addr._id)}
                  className="text-red-500 hover:text-red-700 self-start cursor-pointer"
                  aria-label="Delete address"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-bold text-base text-[#071C42]">Add New Address</h2>
        <form onSubmit={handleSubmit((vals) => createMutation.mutate(vals))} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <input {...register('label')} placeholder="Label (e.g. Main Office)" className={inputClass} />
            {errors.label && <p className="text-xs text-red-600 mt-1">{errors.label.message}</p>}
          </div>
          <div>
            <input {...register('line1')} placeholder="Street / Area *" className={inputClass} />
            {errors.line1 && <p className="text-xs text-red-600 mt-1">{errors.line1.message}</p>}
          </div>
          <div>
            <input {...register('city')} placeholder="City (e.g. Bhadrak) *" className={inputClass} />
            {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city.message}</p>}
          </div>
          <div>
            <input {...register('postalCode')} placeholder="6-digit PIN (e.g. 756101) *" className={inputClass} />
            {errors.postalCode && <p className="text-xs text-red-600 mt-1">{errors.postalCode.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="accent" size="sm" loading={createMutation.isPending}>
              Save Address
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function SavedPreferencesPage() {
  const { t, i18n } = useTranslation('portal');
  const addToast = useToastStore((s) => s.addToast);
  const { data: prefs } = useQuery({ queryKey: ['my-preferences'], queryFn: portalApi.getPreferences });

  const { register, handleSubmit, reset } = useForm({ resolver: zodResolver(preferencesSchema) });

  useEffect(() => {
    if (prefs) reset(prefs);
  }, [prefs, reset]);

  const mutation = useMutation({
    mutationFn: portalApi.updatePreferences,
    onSuccess: (updated) => {
      if (updated?.preferredLanguage) i18n.changeLanguage(updated.preferredLanguage);
      addToast({ variant: 'success', title: 'Preferences Saved' });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  return (
    <Card className="p-6 space-y-5 max-w-xl">
      <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.preferences')}</h1>
      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4 text-sm">
        <div>
          <label className="block text-xs font-semibold text-[#071C42] mb-1">Language</label>
          <select {...register('preferredLanguage')} className="w-full rounded-xl border border-slate-200 px-3 py-2">
            <option value="en">English</option>
            <option value="or">ଓଡ଼ିଆ (Odia)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" {...register('notifyInApp')} />
          <span>In-App Real-Time Notifications</span>
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" {...register('notifyEmail')} />
          <span>Email Notifications</span>
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" {...register('notifySms')} />
          <span>SMS / WhatsApp Updates</span>
        </label>
        <Button type="submit" variant="accent" loading={mutation.isPending}>
          Save Preferences
        </Button>
      </form>
    </Card>
  );
}

export function AccountSettingsPage() {
  const { t } = useTranslation('portal');
  const navigate = useNavigate();
  const clearSession = useAuthStore((s) => s.clearSession);
  const addToast = useToastStore((s) => s.addToast);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data: sessions = [], refetch: refetchSessions } = useQuery({
    queryKey: ['my-sessions'],
    queryFn: portalApi.getSessions,
  });

  const otpSendMutation = useMutation({
    mutationFn: () => portalApi.sendPhoneOtp(phone),
    onSuccess: (res) => {
      addToast({
        variant: 'info',
        title: 'OTP Sent',
        message: res?.devPreviewOtp ? `Sandbox OTP: ${res.devPreviewOtp}` : 'Check your phone.',
      });
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const otpVerifyMutation = useMutation({
    mutationFn: () => portalApi.verifyPhoneOtp({ phone, otp }),
    onSuccess: () => addToast({ variant: 'success', title: 'Verified', message: 'Phone number verified.' }),
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const deactivateMutation = useMutation({
    mutationFn: portalApi.deactivateAccount,
    onSuccess: () => {
      clearSession();
      navigate('/');
    },
  });

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <h1 className="font-display text-xl font-extrabold text-[#071C42]">{t('nav.settings')}</h1>
        <h2 className="font-bold text-sm text-[#071C42]">Phone OTP Verification</h2>
        <div className="flex flex-wrap gap-2">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <Button variant="primary" size="sm" onClick={() => otpSendMutation.mutate()}>
            Send OTP
          </Button>
          <input
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="6-digit OTP"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm w-32"
          />
          <Button variant="accent" size="sm" onClick={() => otpVerifyMutation.mutate()}>
            Verify OTP
          </Button>
        </div>
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="font-bold text-base text-[#071C42]">Active Sessions ({sessions.length})</h2>
        {sessions.map((s) => (
          <div key={s._id} className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-50">
            <div>
              <p className="font-semibold text-[#071C42]">{s.userAgent || 'Browser Session'}</p>
              <p className="text-slate-500">IP: {s.ipAddress || 'Unknown'}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await portalApi.revokeSession(s._id);
                refetchSessions();
              }}
            >
              Revoke
            </Button>
          </div>
        ))}
      </Card>

      <Card className="p-6 border-red-200">
        <h2 className="font-bold text-base text-red-700">Deactivate Account</h2>
        <p className="text-xs text-slate-600 mt-1 mb-4">
          Deactivating your account signs out all active sessions and disables login access.
        </p>
        <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
          Deactivate My Account
        </Button>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => deactivateMutation.mutate()}
        title="Deactivate Account"
        message="Are you sure you want to deactivate your SAFETRUE account?"
        loading={deactivateMutation.isPending}
      />
    </div>
  );
}
