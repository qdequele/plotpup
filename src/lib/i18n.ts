import { messages } from './messages';

export const languages = { en: 'English', fr: 'Français', es: 'Español', de: 'Deutsch', it: 'Italiano' };
export type Language = keyof typeof languages;
type Message = keyof typeof messages;
const column = { fr: 0, es: 1, de: 2, it: 3 } as const;
let current: Language = 'en';

export function isLanguage(value?: string | null): value is Language {
  return !!value && Object.prototype.hasOwnProperty.call(languages, value);
}

export function deviceLanguage(codes: (string | null)[]): Language {
  return codes.find(isLanguage) ?? 'en';
}

export const locale = () => current;
export function setLocale(value: Language) {
  current = value;
}

export function tr(key: Message, ...args: unknown[]): string {
  const pattern = current === 'en' ? key : messages[key][column[current]];
  return pattern.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)]));
}

const plurals = {
  movie: 'movies', show: 'shows', episode: 'episodes', 'watched episode': 'watched episodes',
  other: 'others', item: 'items', change: 'changes',
} as const;

export function countNoun(count: number, noun: keyof typeof plurals) {
  return `${count.toLocaleString(current)} ${tr(count === 1 ? noun : plurals[noun])}`;
}
