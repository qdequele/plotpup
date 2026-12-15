import { getLocales } from 'expo-localization';
import { useSyncExternalStore } from 'react';

import { getSetting, setSetting } from './db';
import { deviceLanguage, isLanguage, locale, setLocale, type Language } from './i18n';

type Preference = Language | 'auto';
const stored = getSetting('language');
let preference: Preference = isLanguage(stored) ? stored : 'auto';
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function refreshLanguage() {
  setLocale(preference === 'auto' ? deviceLanguage(getLocales().map(l => l.languageCode)) : preference);
  listeners.forEach(listener => listener());
}
refreshLanguage();

export function chooseLanguage(next: Preference) {
  setSetting('language', next === 'auto' ? null : next);
  preference = next;
  refreshLanguage();
}

export const useLanguage = () => useSyncExternalStore(subscribe, locale);
export const useLanguagePreference = () => useSyncExternalStore(subscribe, () => preference);
