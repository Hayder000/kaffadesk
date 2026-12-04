import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from '@/i18n/locales/ar.json';
import en from '@/i18n/locales/en.json';
import type { Locale } from '@/types/domain';

export const LOCALE_STORAGE_KEY = 'kaffadesk_locale';

export function getInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'ar') return saved;
  } catch {
    // Ignore storage access issues
  }
  return 'ar';
}

export function applyDocumentLocale(locale: Locale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
}

const initialLocale = getInitialLocale();
applyDocumentLocale(initialLocale);

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: initialLocale,
  fallbackLng: 'ar',
  interpolation: {
    escapeValue: false,
  },
});

export function setAppLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage quota issues
  }
  applyDocumentLocale(locale);
  void i18n.changeLanguage(locale);
}

export { i18n };
