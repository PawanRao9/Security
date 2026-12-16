import React from 'react';
import { Link } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Drawer } from './Drawer.jsx';
import { LanguageSelector } from './LanguageSelector.jsx';
import { Button } from './Button.jsx';

export function MobileNavigation({
  open,
  onClose,
  links = [],
  sections = [],
  phones = ['9205535973', '8260543220'],
}) {
  const { t } = useTranslation('common');

  const renderItem = (item) => {
    const cls =
      'px-3.5 py-2 rounded-xl text-sm font-medium text-[#071C42] hover:bg-[#F7FAFF] hover:text-[#123D78] transition-colors block';
    if (item.href) {
      return (
        <a key={item.href} href={item.href} onClick={onClose} className={cls}>
          {item.label}
        </a>
      );
    }
    return (
      <Link key={item.to} to={item.to} onClick={onClose} className={cls}>
        {item.label}
      </Link>
    );
  };

  return (
    <Drawer open={open} onClose={onClose} title="SAFETRUE" side="right">
      <div className="flex flex-col h-full gap-6 overflow-y-auto">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            {t('language.label')}
          </p>
          <LanguageSelector compact />
        </div>

        <nav className="flex flex-col gap-4" aria-label="Mobile Navigation">
          {sections.length > 0 ? (
            sections.map((section) => (
              <div key={section.title} className="space-y-1">
                <p className="px-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {section.title}
                </p>
                <div className="flex flex-col gap-0.5">{section.items.map(renderItem)}</div>
              </div>
            ))
          ) : (
            <div className="flex flex-col gap-1">{links.map(renderItem)}</div>
          )}
        </nav>

        <div className="mt-auto space-y-3 pt-4 border-t border-slate-100">
          <Link to="/contact?category=quotation" onClick={onClose} className="block">
            <Button variant="accent" className="w-full">
              {t('nav.requestQuote')}
            </Button>
          </Link>
          <div className="space-y-1.5">
            {phones.map((phone) => (
              <a
                key={phone}
                href={`tel:${phone}`}
                className="flex items-center gap-2 text-sm font-semibold text-[#123D78] hover:text-[#071C42]"
              >
                <Phone className="h-4 w-4 text-[#19A7A0]" />
                {phone}
              </a>
            ))}
          </div>
        </div>
      </div>
    </Drawer>
  );
}
