import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from '../locales/en/common.json';
import enHome from '../locales/en/home.json';
import enServices from '../locales/en/services.json';
import enContact from '../locales/en/contact.json';
import enPortal from '../locales/en/portal.json';

import orCommon from '../locales/or/common.json';
import orHome from '../locales/or/home.json';
import orServices from '../locales/or/services.json';
import orContact from '../locales/or/contact.json';
import orPortal from '../locales/or/portal.json';

import hiCommon from '../locales/hi/common.json';
import hiHome from '../locales/hi/home.json';
import hiServices from '../locales/hi/services.json';
import hiContact from '../locales/hi/contact.json';
import hiPortal from '../locales/hi/portal.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', intlLocale: 'en-IN' },
  { code: 'or', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ', intlLocale: 'or-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', intlLocale: 'hi-IN' },
];

export const LANGUAGE_STORAGE_KEY = 'safetrue_lang';

const resources = {
  en: { common: enCommon, home: enHome, services: enServices, contact: enContact, portal: enPortal },
  or: { common: orCommon, home: orHome, services: orServices, contact: orContact, portal: orPortal },
  hi: { common: hiCommon, home: hiHome, services: hiServices, contact: hiContact, portal: hiPortal },
};

export function getSavedLanguage() {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored && ['en', 'or', 'hi'].includes(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage restriction errors
  }
  return 'en';
}

export function persistLanguage(lang) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    document.documentElement.lang = lang === 'or' ? 'or' : lang;
  } catch {
    // Ignore storage restriction errors
  }
}

export function getIntlLocale(lang = 'en') {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.intlLocale || 'en-IN';
}

export function formatCurrencyINR(amount, lang = 'en') {
  return new Intl.NumberFormat(getIntlLocale(lang), {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

export function formatLocalizedDate(value, lang = 'en') {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(getIntlLocale(lang), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function initSafetrueI18n() {
  if (i18n.isInitialized) return i18n;

  const initialLng = getSavedLanguage();

  i18n.use(initReactI18next).init({
    resources,
    lng: initialLng,
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common', 'home', 'services', 'contact', 'portal'],
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

  if (typeof document !== 'undefined') {
    document.documentElement.lang = initialLng;
  }

  i18n.on('languageChanged', (lng) => {
    persistLanguage(lng);
  });

  return i18n;
}

export { i18n };
export default initSafetrueI18n;
