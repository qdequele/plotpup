import { sitePage } from '../../constants/site';
import store from '../../../store.config.json';
import { setLocale } from '../i18n';

afterEach(() => setLocale('en'));

const locales = { en: 'en-US', fr: 'fr-FR', de: 'de-DE', es: 'es-ES', it: 'it' } as const;

it.each(Object.keys(locales) as (keyof typeof locales)[])('matches app and Apple links for %s', language => {
  setLocale(language);
  const base = 'https://plotpup.com' + (language === 'en' ? '' : '/' + language);
  const listing = store.apple.info[locales[language]];
  expect(listing.marketingUrl).toBe(base + (language === 'en' ? '/' : '') + '?lang=' + language);
  expect(sitePage('support')).toBe(base + '/support?lang=' + language);
  expect(sitePage('privacy')).toBe(base + '/privacy?lang=' + language);
  expect(listing.supportUrl).toBe(sitePage('support'));
  expect(listing.privacyPolicyUrl).toBe(sitePage('privacy'));
});
