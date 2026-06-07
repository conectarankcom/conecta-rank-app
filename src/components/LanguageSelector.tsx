import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { SUPPORTED_LANGUAGES, setLanguage, getCurrentLanguage, LanguageCode } from '../i18n';

export default function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<LanguageCode>(getCurrentLanguage());
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const currentLang = SUPPORTED_LANGUAGES.find(l => l.code === current) || SUPPORTED_LANGUAGES[0];

  const handleSelect = (code: LanguageCode) => {
    setLanguage(code);
    setCurrent(code);
    setOpen(false);
    document.documentElement.lang = code;
  };

  if (compact) {
    return (
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/60 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-all"
          aria-label={t('common.selectLanguage')}
        >
          <span className="flex items-center gap-2">
            <span className="text-base leading-none">{currentLang.flag}</span>
            <span className="font-mono uppercase tracking-wider text-[10px]">{currentLang.short}</span>
          </span>
          <ChevronDown className={`h-3.5 w-3.5 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && (
          <div className="absolute bottom-full left-0 right-0 mb-2 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang.code)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs transition-colors ${
                  lang.code === current
                    ? 'bg-violet-600/15 text-violet-300'
                    : 'text-slate-300 hover:bg-slate-900'
                }`}
              >
                <span className="text-base leading-none">{lang.flag}</span>
                <span className="flex-1 text-left font-medium">{lang.label}</span>
                {lang.code === current && <Check className="h-3.5 w-3.5 text-violet-400" />}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950/60 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-all"
        aria-label={t('common.selectLanguage')}
      >
        <Globe className="h-3.5 w-3.5 text-slate-500" />
        <span className="text-base leading-none">{currentLang.flag}</span>
        <span className="font-mono uppercase tracking-wider text-[10px]">{currentLang.short}</span>
        <ChevronDown className={`h-3 w-3 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleSelect(lang.code)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs transition-colors ${
                lang.code === current
                  ? 'bg-violet-600/15 text-violet-300'
                  : 'text-slate-300 hover:bg-slate-900'
              }`}
            >
              <span className="text-base leading-none">{lang.flag}</span>
              <span className="flex-1 text-left font-medium">{lang.label}</span>
              {lang.code === current && <Check className="h-3.5 w-3.5 text-violet-400" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
