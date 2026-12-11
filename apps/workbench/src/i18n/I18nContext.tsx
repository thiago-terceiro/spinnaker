import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import en from './locales/en.json';
import es from './locales/es.json';
import ptBr from './locales/pt-BR.json';

export type SupportedLocale = 'en' | 'pt-BR' | 'es';
export type TranslationKey = keyof typeof en;

const CATALOGS: Record<SupportedLocale, Record<TranslationKey, string>> = {
  en,
  'pt-BR': ptBr,
  es,
};

export interface I18nContextValue {
  locale: SupportedLocale;
  intlLocale: string;
  setLocale: (locale: SupportedLocale) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);
const LOCALE_STORAGE_KEY = 'spinnaker.workbench.locale';

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'pt-BR' || saved === 'es') return saved;
    return 'en';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    }
  }, [locale]);

  const setLocale = (next: SupportedLocale) => {
    setLocaleState(next);
  };

  const t = (key: TranslationKey, params?: Record<string, string | number>): string => {
    let text = CATALOGS[locale][key] ?? CATALOGS.en[key];
    if (params) {
      for (const [paramKey, paramValue] of Object.entries(params)) {
        text = text.replaceAll(`{${paramKey}}`, String(paramValue));
      }
    }
    return text;
  };

  const intlLocale = locale === 'en' ? 'en-IE' : locale;

  return (
    <I18nContext.Provider value={{ locale, intlLocale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
