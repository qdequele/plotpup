import { tr } from '@/lib/i18n';
/**
 * How a watch went: what it felt like, where it was watched, with whom, and the favourite character.
 * Asked after an episode or a movie is marked watched (two questions), and editable in full on its page.
 *
 * The choices live here, without React Native, so db.ts can check what it stores and the rules are
 * unit-tested in src/lib/__tests__/watch-details-test.ts. Feelings are stored as one comma-separated
 * text ('loved,funny'), which keeps the single reaction older versions stored valid.
 */

export const FEELINGS = [
  { key: 'loved', emoji: '😍', get label() { return tr("Loved it"); } },
  { key: 'funny', emoji: '😂', get label() { return tr("Funny"); } },
  { key: 'shocked', emoji: '😱', get label() { return tr("Shocked"); } },
  { key: 'tense', emoji: '😬', get label() { return tr("Tense"); } },
  { key: 'sad', emoji: '😢', get label() { return tr("Sad"); } },
  { key: 'meh', emoji: '😐', get label() { return tr("Meh"); } },
] as const;

export const PLATFORMS = [
  { key: 'netflix', label: 'Netflix' },
  { key: 'prime', label: 'Prime Video' },
  { key: 'disney', label: 'Disney+' },
  { key: 'canal', label: 'Canal+' },
  { key: 'apple', label: 'Apple TV+' },
  { key: 'max', label: 'Max' },
  { key: 'paramount', label: 'Paramount+' },
  { key: 'cinema', get label() { return tr("Cinema"); }, movieOnly: true },
  { key: 'tv', label: 'TV' },
  { key: 'other', get label() { return tr("Other"); } },
] as const;

export const COMPANIONS = [
  { key: 'alone', get label() { return tr("Alone"); } },
  { key: 'partner', get label() { return tr("My partner"); } },
  { key: 'family', get label() { return tr("Family"); } },
  { key: 'friends', get label() { return tr("Friends"); } },
] as const;

export type WatchDetails = {
  reaction: string | null; // feelings, comma-separated
  platform: string | null;
  company: string | null;
  favorite_character: string | null;
};

/** The longest character name kept, as the server allows. */
export const CHARACTER_MAX = 100;

const known = (list: readonly { key: string }[], key: string) => list.some((o) => o.key === key);

/** The feelings of a stored reaction, in FEELINGS order, unknown keys dropped. */
export function feelingsOf(reaction: string | null | undefined): string[] {
  const keys = new Set((reaction ?? '').split(',').map((k) => k.trim()));
  return FEELINGS.filter((f) => keys.has(f.key)).map((f) => f.key);
}

/** The reaction to store once `key` is switched on or off; null when no feeling is left. */
export function toggleFeeling(reaction: string | null | undefined, key: string): string | null {
  const now = new Set(feelingsOf(reaction));
  if (now.has(key)) now.delete(key);
  else if (known(FEELINGS, key)) now.add(key);
  const out = FEELINGS.filter((f) => now.has(f.key)).map((f) => f.key);
  return out.length ? out.join(',') : null;
}

export function feelingOf(key: string) {
  return FEELINGS.find((f) => f.key === key);
}

/** The platforms offered for an episode or a movie: cinemas only show movies. */
export function platformsFor(kind: 'episode' | 'movie') {
  return PLATFORMS.filter((p) => kind === 'movie' || !('movieOnly' in p));
}

/** Checks a change before it is stored; throws on a value the app does not offer. */
export function checkDetails(patch: Partial<WatchDetails>) {
  if (patch.reaction != null && feelingsOf(patch.reaction).join(',') !== patch.reaction) throw new Error(tr("Unknown feeling."));
  if (patch.platform != null && !known(PLATFORMS, patch.platform)) throw new Error(tr("Unknown platform."));
  if (patch.company != null && !known(COMPANIONS, patch.company)) throw new Error(tr("Unknown company."));
  if (patch.favorite_character != null && (patch.favorite_character.trim() === '' || patch.favorite_character.length > CHARACTER_MAX))
    throw new Error(tr("A favourite character is 1 to 100 characters."));
}
