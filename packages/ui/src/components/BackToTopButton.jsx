import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);
  const { t } = useTranslation('common');

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={t('actions.backToTop')}
      title={t('actions.backToTop')}
      className="fixed bottom-20 right-5 z-40 p-3 rounded-full bg-[#071C42] text-[#F5C928] shadow-xl border border-[#F5C928]/40 hover:bg-[#123D78] transition-all cursor-pointer"
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
