import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button, Card, useToastStore } from '@safetrue/ui';
import { portalApi } from '../../services/portalApi.js';

export function ForgotPasswordPage() {
  const { t } = useTranslation('portal');
  const addToast = useToastStore((s) => s.addToast);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState('request');

  const forgotMutation = useMutation({
    mutationFn: () => portalApi.forgotPassword(email),
    onSuccess: (res) => {
      if (res?.previewResetToken) setToken(res.previewResetToken);
      addToast({ variant: 'info', title: 'Reset Requested', message: 'Check your email or use the reset token.' });
      setStep('reset');
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const resetMutation = useMutation({
    mutationFn: () => portalApi.resetPassword({ token, password }),
    onSuccess: () => {
      addToast({ variant: 'success', title: 'Password Updated', message: 'You can now sign in.' });
      setStep('done');
    },
    onError: (err) => addToast({ variant: 'error', title: 'Error', message: err.message }),
  });

  const inputClass = 'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#071C42]';

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-14 bg-[#F7FAFF]">
      <Card className="max-w-md w-full p-8 space-y-5">
        <h1 className="font-display text-2xl font-extrabold text-[#071C42]">{t('auth.forgotTitle')}</h1>

        {step === 'request' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              forgotMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('auth.email')}</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <Button type="submit" variant="accent" className="w-full" loading={forgotMutation.isPending}>
              Send Reset Link
            </Button>
          </form>
        )}

        {step === 'reset' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              resetMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#071C42] mb-1">Reset Token</label>
              <input required value={token} onChange={(e) => setToken(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#071C42] mb-1">New Password</label>
              <input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            </div>
            <Button type="submit" variant="accent" className="w-full" loading={resetMutation.isPending}>
              Reset Password
            </Button>
          </form>
        )}

        {step === 'done' && (
          <div className="space-y-4 text-sm text-slate-700">
            <p>Your password has been reset successfully.</p>
            <Link to="/login">
              <Button variant="primary" className="w-full">
                {t('auth.signIn')}
              </Button>
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}
