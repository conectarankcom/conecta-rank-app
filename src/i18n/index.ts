import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import ptPT from './locales/pt-PT.json';
import enGB from './locales/en-GB.json';
import esES from './locales/es-ES.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'pt-PT', i18nCode: 'pt', label: 'Português', short: 'PT', flag: '🇵🇹' },
  { code: 'en-GB', i18nCode: 'en', label: 'English', short: 'EN', flag: '🇬🇧' },
  { code: 'es-ES', i18nCode: 'es', label: 'Español', short: 'ES', flag: '🇪🇸' },
] as const;

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code'];

const STORAGE_KEY = 'conecta-rank:language';

function getI18nCode(lang: LanguageCode): string {
  return SUPPORTED_LANGUAGES.find(l => l.code === lang)?.i18nCode ?? 'pt';
}

function detectInitialLanguage(): LanguageCode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'pt-PT' || stored === 'en-GB' || stored === 'es-ES') {
      return stored;
    }
  } catch {
    /* noop */
  }
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language?.toLowerCase() ?? '';
    if (lang.startsWith('en')) return 'en-GB';
    if (lang.startsWith('es')) return 'es-ES';
  }
  return 'pt-PT';
}

const initialLng = getI18nCode(detectInitialLanguage());

void i18n
  .use(initReactI18next)
  .init({
    resources: {
      pt: { translation: ptPT },
      en: { translation: enGB },
      es: { translation: esES },
    },
    lng: initialLng,
    fallbackLng: 'pt',
    supportedLngs: ['pt', 'en', 'es'],
    debug: import.meta.env.DEV,
    interpolation: {
      escapeValue: false,
    },
    nsSeparator: false,
    keySeparator: '.',
    react: {
      useSuspense: false,
    },
    returnNull: false,
  });

export function setLanguage(lang: LanguageCode): void {
  void i18n.changeLanguage(getI18nCode(lang));
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* noop */
  }
}

export function getCurrentLanguage(): LanguageCode {
  const current = i18n.language;
  if (current === 'en') return 'en-GB';
  if (current === 'es') return 'es-ES';
  return 'pt-PT';
}

export default i18n;
