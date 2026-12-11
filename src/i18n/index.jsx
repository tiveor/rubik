import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import en from './en';
import es from './es';

const DICTS = { en, es };
const STORAGE_KEY = 'rubik.lang';

function initialLang() {
  const saved = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY);
  if (saved && DICTS[saved]) return saved;
  const nav = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  return nav.toLowerCase().startsWith('es') ? 'es' : 'en';
}

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(initialLang);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback((key, vars = {}) => {
    const text = DICTS[lang][key] ?? DICTS.en[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  }, [lang]);

  const has = useCallback((key) => key in DICTS[lang] || key in DICTS.en, [lang]);

  return <I18nContext.Provider value={{ lang, setLang, t, has }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
