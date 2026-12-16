import { computeCards, FIXED_CARDS } from '../badges';
import { cardArt } from '../card-art';
import { setLocale, tr } from '../i18n';

const cards = computeCards({ events: [], finished: [], lists: [], rated: 0 }, () => 0);

afterEach(() => setLocale('en'));

it('assigns a named illustration to every fixed achievement by stable ID', () => {
  expect(Object.keys(cardArt).sort()).toEqual(cards.map(card => card.id).sort());
  for (const card of cards) expect(cardArt[card.id]?.image).toBeDefined();
});

it.each(['en', 'fr', 'es', 'de', 'it'] as const)('has unique collectible names in %s', language => {
  setLocale(language);
  const names = cards.map(card => tr(cardArt[card.id]!.name));
  expect(new Set(names).size).toBe(FIXED_CARDS);
});
