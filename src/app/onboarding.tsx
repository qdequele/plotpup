import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, ErrorState, Icon, Poster, Segmented, T } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { starterLists } from '@/lib/collections';
import { meiliConfigured, type CollectionItem } from '@/lib/meili';
import { completeOnboarding, deferOnboarding } from '@/lib/onboarding';
import { titleKey, useCollection, useCollections, useLibraryStatus, useMarkSeen, type SeenTarget } from '@/lib/queries';

type Kind = 'movie' | 'tv';
const COLUMNS = 3;
const key = (t: SeenTarget) => titleKey(t.kind, t.tmdb_id);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The first screen after signing in, shown once per account (see onboarding.ts): tap what you have already seen
 * in the best-rated lists, all time and by decade, then mark it all at once. Picks are kept while moving between
 * lists. The root layout opens the app when this is finished.
 */
export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [kind, setKind] = useState<Kind>('movie');
  const [chosen, setChosen] = useState<Partial<Record<Kind, string>>>({});
  const [picked, setPicked] = useState<Map<string, SeenTarget>>(new Map());
  const [done, setDone] = useState(0);

  const collections = useCollections();
  const library = useLibraryStatus();
  const mark = useMarkSeen(setDone);

  const lists = starterLists(collections.data ?? [], kind);
  const listId = chosen[kind] ?? lists[0]?.id;
  const list = useCollection(listId ?? '', !!listId);
  const tile = (width - Spacing.lg * 2 - Spacing.md * (COLUMNS - 1)) / COLUMNS;

  const toggle = (t: CollectionItem) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    setPicked((m) => {
      const next = new Map(m);
      if (next.has(key(t))) next.delete(key(t));
      else next.set(key(t), { kind: t.kind, tmdb_id: t.tmdb_id });
      return next;
    });
  };

  const finish = () => {
    const targets = [...picked.values()];
    if (targets.length === 0) return completeOnboarding();
    setDone(0);
    mark.mutate(targets, {
      onSuccess: (failed) => {
        if (failed.length > 0) {
          Alert.alert(
            'Some titles were not marked',
            `${plural(failed.length, 'title', 'titles')} could not be loaded. You can mark them later from Discover.`
          );
        }
        completeOnboarding();
      },
      onError: (e) => Alert.alert('Something went wrong', e.message),
    });
  };

  // Without the lists there is nothing to pick from: let the app open, and ask again at the next launch.
  const broken = !meiliConfigured || collections.isError || (collections.isSuccess && starterLists(collections.data, 'movie').length + starterLists(collections.data, 'tv').length === 0);
  if (broken) {
    return (
      <View style={[styles.center, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <T variant="title">What have you seen?</T>
        {collections.error ? <ErrorState error={collections.error} /> : <T variant="caption">The lists are not available right now.</T>}
        <Button title="Try again" icon="refresh" kind="secondary" loading={collections.isFetching} onPress={() => collections.refetch()} />
        <Button title="Later" kind="ghost" onPress={deferOnboarding} />
      </View>
    );
  }

  const movies = [...picked.values()].filter((t) => t.kind === 'movie').length;
  const shows = picked.size - movies;
  const total = mark.variables?.length ?? picked.size;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <T variant="caption">
          Tap everything you have already watched. It fills your profile and your stats, and you can always add more
          later.
        </T>
        <Segmented
          options={[
            { key: 'movie', label: movies ? `Movies · ${movies}` : 'Movies' },
            { key: 'tv', label: shows ? `Series · ${shows}` : 'Series' },
          ]}
          value={kind}
          onChange={setKind}
        />
      </View>
      <View>
        <ScrollView key={kind} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {lists.map((l) => {
            const active = l.id === listId;
            return (
              <Pressable
                key={l.id}
                onPress={() => setChosen((c) => ({ ...c, [kind]: l.id }))}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.chip, active && styles.chipActive]}>
                <T style={{ fontWeight: '600', color: active ? Colors.onAccent : Colors.textSecondary }}>{l.label}</T>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={list.data?.items ?? []}
        key={listId} // each list starts at its top
        numColumns={COLUMNS}
        keyExtractor={key}
        columnWrapperStyle={{ gap: Spacing.md }}
        contentContainerStyle={{ padding: Spacing.lg, paddingBottom: insets.bottom + 140, gap: Spacing.md }}
        ListEmptyComponent={list.error ? <ErrorState error={list.error} /> : <ActivityIndicator style={{ marginTop: Spacing.xxl }} />}
        renderItem={({ item }) => {
          const k = key(item);
          const seen = library.status.get(k) === 'seen'; // already in the library: nothing to do
          const selected = picked.has(k);
          return (
            <Pressable
              onPress={() => toggle(item)}
              disabled={seen || mark.isPending}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected || seen, disabled: seen }}
              accessibilityLabel={seen ? `${item.name}, already seen` : item.name}
              style={({ pressed }) => [{ width: tile }, pressed && { opacity: 0.7 }]}>
              <View>
                <Poster path={item.poster_path} width={tile} label={item.name} style={(selected || seen) && styles.dim} />
                {selected || seen ? (
                  <View style={[styles.badge, { backgroundColor: selected ? Colors.accent : Colors.textSecondary }]}>
                    <Icon name="check" size={14} color={Colors.onAccent} />
                  </View>
                ) : null}
              </View>
              <T variant="caption" numberOfLines={1} style={{ marginTop: 4 }}>
                {item.name}
              </T>
            </Pressable>
          );
        }}
      />

      <View style={[styles.bar, { paddingBottom: insets.bottom + Spacing.md }]}>
        {mark.isPending ? (
          <Button title={`Marking ${Math.min(done + 1, total)} of ${total}…`} loading onPress={() => {}} />
        ) : picked.size > 0 ? (
          <Button title={`Mark ${plural(picked.size, 'title', 'titles')} as seen`} icon="checkCircle" onPress={finish} />
        ) : (
          <Button title="I haven’t seen any of these" kind="secondary" onPress={finish} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', padding: Spacing.lg, gap: Spacing.md },
  header: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.md },
  chips: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, gap: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  dim: { opacity: 0.45 },
  badge: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 24,
    height: 24,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    backgroundColor: Colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
});
