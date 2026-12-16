import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@safetrue/ui';

export function NotFoundPage() {
  const { t } = useTranslation('common');

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-20">
      <div className="max-w-lg text-center">
        <div className="h-16 w-16 rounded-2xl bg-[#071C42] text-[#F5C928] flex items-center justify-center mx-auto mb-5">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <p className="font-display text-5xl font-extrabold text-[#123D78]">404</p>
        <h1 className="font-display text-2xl font-bold text-[#071C42] mt-2">
          {t('pages.notFoundTitle')}
        </h1>
        <p className="text-sm text-slate-600 mt-2 mb-7">{t('pages.notFoundDescription')}</p>
        <Link to="/">
          <Button variant="primary" size="lg">
            {t('pages.backHome')}
          </Button>
        </Link>
      </div>
    </div>
  );
}
