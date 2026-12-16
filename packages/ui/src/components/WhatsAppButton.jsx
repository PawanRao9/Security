import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function WhatsAppButton({ phone = '919205535973' }) {
  const { t } = useTranslation('common');
  const message = encodeURIComponent(
    'Hello SAFETRUE Security & Consultancy Pvt. Ltd., I would like to inquire about your security services.'
  );
  const href = `https://wa.me/${phone}?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('actions.whatsappChat')}
      title={t('actions.whatsappChat')}
      className="fixed bottom-6 left-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#19A7A0] text-white shadow-xl hover:bg-[#148c86] hover:scale-105 transition-all text-xs sm:text-sm font-semibold"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">{t('actions.whatsappChat')}</span>
    </a>
  );
}
