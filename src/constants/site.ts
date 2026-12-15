import { locale } from '@/lib/i18n';

export const SITE_URL = 'https://showframe.vercel.app';

export function sitePage(page: 'privacy' | 'support') {
  const language = locale();
  return `${SITE_URL}${language === 'en' ? '' : '/' + language}/${page}/?lang=${language}`;
}
