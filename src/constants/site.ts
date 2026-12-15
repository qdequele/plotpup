import { locale } from '@/lib/i18n';

export const SITE_URL = 'https://plotpup.com';

export function sitePage(page: 'privacy' | 'support') {
  const language = locale();
  return `${SITE_URL}${language === 'en' ? '' : '/' + language}/${page}?lang=${language}`;
}
