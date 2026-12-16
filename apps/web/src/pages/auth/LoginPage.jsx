import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { loginSchema } from '@safetrue/validation';
import { Button, Card, useToastStore } from '@safetrue/ui';
import { portalApi } from '../../services/portalApi.js';
import { redirectToRoleInterface } from '../../services/roleRedirect.js';
import { useAuthStore } from '../../stores/useAuthStore.js';

export function LoginPage() {
  const { t } = useTranslation('portal');
  const navigate = useNavigate();
  const location = useLocation();
  const { accessToken, user, setSession } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!accessToken || !user) return;
    if (redirectToRoleInterface({ token: accessToken, user })) return;
    navigate('/', { replace: true });
  }, [accessToken, user, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const mutation = useMutation({
    mutationFn: portalApi.login,
    onSuccess: (data) => {
      const token = data.accessToken || data.token;
      if (redirectToRoleInterface({ token, user: data.user })) {
        return;
      }
      setSession({
        accessToken: token,
        refreshToken: data.refreshToken,
        user: data.user,
      });
      addToast({ variant: 'success', title: 'Welcome', message: `Signed in as ${data.user.fullName}` });
      navigate(location.state?.from && location.state.from !== '/login' ? location.state.from : '/', { replace: true });
    },
    onError: (err) => {
      addToast({ variant: 'error', title: 'Sign In Failed', message: err.message });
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
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#19A7A0]/15 text-[#0F766E] mb-2">
            <Lock className="h-3 w-3" /> Role-Based Portal Access
          </span>
          <h1 className="font-display text-2xl font-extrabold text-[#071C42]">{t('auth.loginTitle')}</h1>
          <p className="text-xs text-slate-500 mt-1">
            Sign in with your Customer, Employee, or Admin credentials to enter your interface.
          </p>
        </div>

        <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#071C42] mb-1">{t('auth.email')}</label>
            <input type="email" {...register('email')} placeholder="you@example.com" className={inputClass} />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-[#071C42]">{t('auth.password')}</label>
              <Link to="/forgot-password" className="text-xs text-[#123D78] hover:underline">
                {t('auth.forgotLink')}
              </Link>
            </div>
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
            {t('auth.signIn')}
          </Button>
        </form>

        <p className="text-xs text-center text-slate-600">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-semibold text-[#123D78] hover:underline">
            {t('auth.register')}
          </Link>
        </p>
      </Card>
    </div>
  );
}
