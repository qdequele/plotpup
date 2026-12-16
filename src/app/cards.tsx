import { tr } from '@/lib/i18n';
/**
 * The card collection: every card by set, earned ones in colour and locked ones with how far along you are.
 * With `user`, someone else's collection from their public profile (earned cards only).
 */
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardThumbnail } from '@/components/badge-card';
import { EmptyState, Loading, ProgressBar, T } from '@/components/ui';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { FAMILIES, RARITIES, type Card, type Rarity } from '@/lib/badges';
import { useCards } from '@/lib/badge-store';
import { usePublicProfile } from '@/lib/social';


export default function CardsScreen() {
  const { user } = useLocalSearchParams<{ user?: string }>();
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  const columns = Math.max(2, Math.floor((screen - 2 * Spacing.lg + Spacing.md) / (106 + Spacing.md)));
  const cardWidth = Math.floor((screen - Spacing.lg * 2 - Spacing.md * (columns - 1)) / columns);

  const mine = useCards();
  const theirs = usePublicProfile(user ?? '');

  let cards: Card[];
  if (user) {
    if (theirs.isLoading) return <Loading />;
    cards = (theirs.data?.badges ?? [])
      .map((b) => ({ ...b.card, earnedAt: Date.parse(b.earned_at), value: 1, target: 1 }))
      .sort((a, b) => a.number - b.number);
  } else {
    if (!mine.ready && mine.cards.length === 0) return <Loading />;
    cards = mine.cards;
  }
  const earned = cards.filter((c) => c.earnedAt !== null);
  const counts = (Object.keys(RARITIES) as Rarity[]).map((r) => ({ r, n: earned.filter((c) => c.rarity === r).length }));

  const open = (c: Card) =>
    router.push({ pathname: '/card/[id]', params: user ? { id: c.id, user } : { id: c.id } });

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }}>
      <Stack.Screen options={{ title: user ? tr("@{0}’s cards", user) : tr("Cards") }} />

      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm }}>
          <T style={styles.count}>{earned.length}</T>
          <T variant="caption">{user ? (earned.length === 1 ? tr("card collected") : tr("cards collected")) : tr("of {0} collected", cards.length)}</T>
        </View>
        {!user && cards.length > 0 && <ProgressBar value={earned.length / cards.length} />}
        <View style={styles.rarities}>
          {counts.map(({ r, n }) => (
            <View key={r} style={[styles.rarity, { backgroundColor: RARITIES[r].paper }]}>
              <T variant="caption" color={RARITIES[r].color} style={{ fontFamily: Fonts.bold }}>
                {RARITIES[r].label} · {n}
              </T>
            </View>
          ))}
        </View>
        {!user ? (
          <T variant="caption">
            {mine.streak.current > 0
              ? tr("Current streak: {0} {1} · best {2}", mine.streak.current, mine.streak.current === 1 ? tr("day") : tr("days"), mine.streak.best)
              : tr("Watch something today to start a streak{0}.", mine.streak.best ? tr(" · best {0} days", mine.streak.best) : '')}
          </T>
        ) : null}
      </View>

      {user && earned.length === 0 ? <EmptyState icon="badge" title={tr("No cards yet")} message={tr("@{0} hasn’t collected a card yet.", user)} /> : null}

      {FAMILIES.map((f) => {
        const set = cards.filter((c) => c.family === f.key);
        if (set.length === 0) return null;
        const got = set.filter((c) => c.earnedAt !== null).length;
        return (
          <View key={f.key} style={styles.section}>
            <View style={styles.sectionHead}>
              <T variant="section" style={{ flexShrink: 1 }}>{f.title}</T>
              {!user ? <T variant="caption">{`${got} / ${set.length}`}</T> : null}
            </View>
            <View style={styles.grid}>
              {set.map((c) => (
                <CardThumbnail key={c.id} card={c} width={cardWidth} onPress={() => open(c)} />
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { marginHorizontal: Spacing.lg, padding: Spacing.lg, backgroundColor: Colors.surface, borderRadius: 24, borderColor: Colors.border, borderWidth: 1, gap: Spacing.md },
  count: { fontFamily: Fonts.display, fontSize: 56, lineHeight: 60, color: Colors.text },
  rarities: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  rarity: { paddingVertical: 5, paddingHorizontal: 9, borderRadius: 99 },
  section: { marginTop: Spacing.xl, paddingHorizontal: Spacing.lg, gap: Spacing.md },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
});
