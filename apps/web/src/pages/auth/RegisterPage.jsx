import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { registerSchema } from '@safetrue/validation';
import { Button, Card, useToastStore } from '@safetrue/ui';
import { portalApi } from '../../services/portalApi.js';
import { useAuthStore } from '../../stores/useAuthStore.js';

export function RegisterPage() {
  const { t, i18n } = useTranslation('portal');
  const navigate = useNavigate();
  const { accessToken, setSession } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (accessToken) navigate('/', { replace: true });
  }, [accessToken, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      preferredLanguage: ['en', 'or', 'hi'].includes(i18n.language) ? i18n.language : 'en',
    },
  });

  const mutation = useMutation({
    mutationFn: portalApi.register,
    onSuccess: (data) => {
      setSession({
        accessToken: data.accessToken || data.token,
        refreshToken: data.refreshToken,
        user: data.user,
      });
      addToast({ variant: 'success', title: 'Account Created', message: 'Welcome to SAFETRUE!' });
      navigate('/', { replace: true });
    },
    onError: (err) => {
      addToast({ variant: 'error', title: 'Registration Failed', message: err.message });
    },
  });

  const inputClass =
    'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#071C42] focus:outline-none focus:ring-2 focus:ring-[#19A7A0]/50';

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-14 bg-gradient-to-br from-[#071C42] via-[#0F2C63] to-[#123D78]">
      <Card className="max-w-md w-full p-8 space-y-6 shadow-2xl border border-white/15">
        <div className="text-center">
          <div className="h-14 w-14 rounded-2xl bg-[#071C42] text-[#F5C928] flex items-center justify-center mx-auto mb-3 border border-[#F5C928]/40 shadow-md">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#071C42]">{t('auth.registerTitle')}</h1>
          <p className="text-xs text-slate-500 mt-1">Create your SAFETRUE Customer account</p>
        </div>

        <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('auth.fullName')} *</label>
            <input {...register('fullName')} className={inputClass} />
            {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('auth.email')} *</label>
            <input type="email" {...register('email')} className={inputClass} />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('auth.phone')}</label>
            <input {...register('phone')} placeholder="9205535973" className={inputClass} />
            {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('auth.password')} *</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#071C42] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>

          <Button type="submit" variant="accent" className="w-full" size="lg" loading={mutation.isPending}>
            {t('auth.register')}
          </Button>
        </form>

        <p className="text-xs text-center text-slate-600">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-semibold text-[#123D78] hover:underline">
            {t('auth.signIn')}
          </Link>
        </p>
      </Card>
    </div>
  );
}
