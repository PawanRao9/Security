import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Phone, Wrench } from 'lucide-react';
import { Button, Card } from '@safetrue/ui';

export function MaintenancePage() {
  const { t } = useTranslation('common');

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-20 bg-[#F7FAFF]">
      <Card className="max-w-xl w-full p-8 text-center space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-[#071C42] text-[#F5C928] flex items-center justify-center mx-auto">
          <Wrench className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42]">
          {t('pages.maintenanceTitle')}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">{t('pages.maintenanceDescription')}</p>
        <div className="pt-3 flex flex-wrap justify-center gap-3">
          <a href="tel:9205535973">
            <Button variant="accent">
              <Phone className="h-4 w-4" />
              Call 9205535973 / 8260543220
            </Button>
          </a>
          <Link to="/">
            <Button variant="outline">{t('pages.backHome')}</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
