import React from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '@safetrue/localization';

export function LanguageSelector({ compact = false, dark = false }) {
  const { i18n } = useTranslation();

  const handleChange = (lng) => {
    i18n.changeLanguage(lng);
  };

  if (compact) {
    return (
      <div className="flex flex-wrap gap-2">
        {SUPPORTED_LANGUAGES.map((lang) => {
          const active = i18n.language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleChange(lang.code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#F5C928] text-[#071C42] border-[#F5C928]'
                  : 'bg-white text-[#071C42] border-slate-200 hover:bg-slate-50'
              }`}
            >
              {lang.nativeLabel}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <label className="inline-flex items-center gap-1.5 text-xs font-medium">
      <Globe className={`h-4 w-4 ${dark ? 'text-[#F5C928]' : 'text-[#123D78]'}`} />
      <select
        aria-label="Select Language"
        value={i18n.language}
        onChange={(e) => handleChange(e.target.value)}
        className={`rounded-lg px-2 py-1 text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#19A7A0] cursor-pointer ${
          dark
            ? 'bg-[#123D78] text-white border-white/20'
            : 'bg-white text-[#071C42] border-slate-200'
        }`}
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} className="text-[#071C42] bg-white">
            {lang.nativeLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
