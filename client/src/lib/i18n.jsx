import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from '../locales/en.js';
import ar from '../locales/ar.js';

const DICT = { en, ar };
const Ctx = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => { try { return localStorage.getItem('sofra_lang') || 'ar'; } catch { return 'ar'; } });
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem('sofra_lang', lang); } catch { /* private mode */ }
  }, [lang]);
  const t = useCallback((key, vars = {}, fallback) => {
    let s = DICT[lang][key] ?? DICT.en[key] ?? fallback ?? key;
    for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{{${k}}}`, v);
    return s;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang: setLangState, t, dir: lang === 'ar' ? 'rtl' : 'ltr' }), [lang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
