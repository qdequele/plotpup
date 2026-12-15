import { computeCards, localizedFace } from '../badges';
import { formatDay, todayISO } from '../format';
import { countNoun, deviceLanguage, setLocale, tr } from '../i18n';
import { messages } from '../messages';

afterEach(() => setLocale('en'));

it('uses the first supported device language and falls back to English', () => {
  expect(deviceLanguage([null, 'nl', 'de', 'fr'])).toBe('de');
  expect(deviceLanguage(['ja'])).toBe('en');
});

it('has four translations for each English source with valid argument indices', () => {
  for (const [source, translations] of Object.entries(messages)) {
    expect(translations).toHaveLength(4);
    for (const translation of translations) {
      if (!translation.trim()) throw new Error(source);
      for (const index of translation.match(/\{\d+\}/g) ?? []) expect(source).toContain(index);
    }
  }
});

it('switches dates, labels and counts without changing the saved card', () => {
  const movie = computeCards({ events: [], finished: [], lists: [], rated: 0 }, () => 0)
    .find(c => c.id === 'movies-1')!;
  setLocale('fr');
  expect(localizedFace(movie).title).toBe('Premier film');
  expect(movie.title).toBe('First movie');
  expect(countNoun(1, 'show')).toBe('1 série');
  expect(countNoun(2, 'show')).toBe('2 séries');
  setLocale('de');
  expect(formatDay(todayISO(1))).toBe('Morgen');
  setLocale('es');
  expect(tr('Movies')).toBe('Películas');
  setLocale('it');
  expect(tr('Language')).toBe('Lingua');
  expect(tr('Hey, {0}!', '$&{0}')).toContain('$&{0}');
});
