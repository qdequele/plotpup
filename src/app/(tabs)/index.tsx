import { tr } from '@/lib/i18n';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, SectionList, StyleSheet, View, useWindowDimensions } from 'react-native';

import { WatchPrompt, askAboutWatch } from '@/components/marks';
import { Pup } from '@/components/pup';
import type { WatchNextItem } from '@/lib/db';
import { useMyProfile } from '@/lib/social';
import { imageUrl } from '@/lib/tmdb';
import { openTitleActions } from '@/components/title-actions';
import {
  Button,
  CheckButton,
  EmptyState,
  Loading,
  Poster,
  ProgressBar,
  ScreenTitle,
  Segmented,
  T,
  useTabInsets,
} from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { episodeCode, formatDay, relativeDays } from '@/lib/format';
import { useMyShows, useRefreshAll, useSetWatched, useUpcoming, useWatchNext } from '@/lib/queries';

type Tab = 'next' | 'upcoming' | 'all';

export default function ShowsScreen() {
  const insets = useTabInsets();
  const [tab, setTab] = useState<Tab>('next');
  const refreshAll = useRefreshAll();

  const refresh = (
    <RefreshControl
      refreshing={refreshAll.isPending}
      onRefresh={() => refreshAll.mutate(true)}
      tintColor={Colors.accent}
      progressViewOffset={insets.top}
    />
  );

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ScreenTitle title="PlotPup" branded />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { key: 'next', label: tr("Watch next") },
          { key: 'upcoming', label: tr("Upcoming") },
          { key: 'all', label: tr("My shows") },
        ]}
      />
      {tab === 'next' && <WatchNext refreshControl={refresh} bottom={insets.bottom} />}
      {tab === 'upcoming' && <Upcoming refreshControl={refresh} bottom={insets.bottom} />}
      {tab === 'all' && <AllShows refreshControl={refresh} bottom={insets.bottom} />}
      <WatchPrompt bottom={insets.bottom - Spacing.sm} />
    </View>
  );
}

type ListProps = { refreshControl: React.ReactElement<typeof RefreshControl>; bottom: number };

function NoShows() {
  return (
    <EmptyState
      icon="tv"
      title={tr("No shows yet")}
      message={tr("Find the shows you watch and add them here to track every episode.")}
      action={<Button title={tr("Discover shows")} icon="search" onPress={() => router.navigate('/discover')} />}
    />
  );
}

// ---------- Watch next ----------

function WatchNext({ refreshControl, bottom }: ListProps) {
  const { data, isLoading } = useWatchNext();
  const shows = useMyShows();
  const setWatched = useSetWatched();
  const progress = useMemo(() => new Map(
    shows.data?.map((show) => [show.id, show.aired ? show.watched / show.aired : 0])
  ), [shows.data]);
  const [cheers, setCheers] = useState(0);
  const { data: profile } = useMyProfile();
  const name = profile?.display_name?.trim().split(/\s+/)[0] || profile?.username;

  function mark(item: WatchNextItem) {
    if (setWatched.isPending) return;
    setWatched.mutate(
      { showId: item.id, episodeIds: [item.ep_id], watched: true },
      {
        onSuccess: () => {
          setCheers((n) => n + 1);
          askAboutWatch('episode', item.ep_id, `${item.name} ${episodeCode(item.season, item.number)}`);
        },
      }
    );
  }

  if (isLoading) return <Loading />;
  if (!data?.length) {
    if (shows.data?.length) {
      return <EmptyState icon="checkCircle" title={tr("All caught up")} message={tr("No aired episodes left to watch. Check Upcoming for what's next.")} />;
    }
    return <NoShows />;
  }

  const [pick, ...queue] = data;
  const still = imageUrl(pick.still_path || pick.backdrop_path, 'w780');
  const runtime = pick.ep_runtime ?? pick.episode_run_time;
  return (
    <FlatList
      data={queue}
      ListHeaderComponent={
        <View>
          <View style={styles.greeting}>
            <View style={{ flex: 1, paddingBottom: Spacing.md }}>
              <T variant="section" numberOfLines={1}>{name ? tr("Hey, {0}!", name) : tr("Hey there!")}</T>
              <T color={Colors.textSecondary}>{tr("Ready for one more?")}</T>
            </View>
            <Pup cheers={cheers} />
          </View>
          <View style={styles.feature}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/show/${pick.id}`)}
              onLongPress={() => openTitleActions({ kind: 'tv', tmdb_id: pick.id, name: pick.name, poster_path: pick.poster_path })}>
              {still ? (
                <View>
                  <Image source={{ uri: still }} recyclingKey={still} transition={200} style={styles.still} />
                  <T variant="caption" style={styles.code}>{episodeCode(pick.season, pick.number)}</T>
                </View>
              ) : (
                <T variant="label" color={Colors.text}>{episodeCode(pick.season, pick.number)}</T>
              )}
              <T variant="title" numberOfLines={2} style={{ marginTop: Spacing.sm }}>{pick.name}</T>
              <T numberOfLines={2} style={{ marginBottom: Spacing.md }}>
                {pick.ep_name || tr("Episode {0}", pick.number)}{runtime ? ` · ${runtime} min` : ''}
              </T>
            </Pressable>
            <Button icon="check" title={tr("Mark as watched")} disabled={setWatched.isPending} onPress={() => mark(pick)} />
          </View>
          {queue.length > 0 && <T variant="section" style={{ marginTop: Spacing.xl }}>{tr("On your couch")}</T>}
        </View>
      }
      keyExtractor={(item) => String(item.id)}
      refreshControl={refreshControl}
      contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: bottom }}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push(`/show/${item.id}`)}
          onLongPress={() => openTitleActions({ kind: 'tv', tmdb_id: item.id, name: item.name, poster_path: item.poster_path })}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
          <Poster path={item.poster_path} width={54} label={item.name} />
          <View style={{ flex: 1, gap: 3 }}>
            <T variant="heading" numberOfLines={1}>
              {item.name}
            </T>
            <T style={{ color: Colors.accent, fontWeight: '600', letterSpacing: 0.5, fontVariant: ['tabular-nums'] }}>
              {episodeCode(item.season, item.number)}
            </T>
            <T variant="caption" numberOfLines={1}>
              {item.ep_name || tr("Episode {0}", item.number)}
            </T>
            {item.remaining > 1 ? (
              <T variant="caption" color={Colors.textMuted}>
                {item.remaining - 1} {tr("more to watch")}
              </T>
            ) : null}
            <ProgressBar value={progress.get(item.id) ?? 0} style={{ marginTop: Spacing.xs }} />
          </View>
          <CheckButton checked={false} size={36} onPress={() => mark(item)} />
        </Pressable>
      )}
    />
  );
}

// ---------- Upcoming ----------

function Upcoming({ refreshControl, bottom }: ListProps) {
  const { data, isLoading } = useUpcoming();
  const sections = useMemo(() => {
    const byDay = new Map<string, NonNullable<typeof data>>();
    for (const ep of data ?? []) {
      const list = byDay.get(ep.air_date) ?? [];
      list.push(ep);
      byDay.set(ep.air_date, list);
    }
    return [...byDay.entries()].map(([day, items]) => ({ day, data: items }));
  }, [data]);

  if (isLoading) return <Loading />;
  if (!sections.length) {
    return <EmptyState icon="calendar" title={tr("Nothing scheduled")} message={tr("Air dates for new episodes of your shows will show up here.")} />;
  }

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item) => String(item.ep_id)}
      refreshControl={refreshControl}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: bottom }}
      renderSectionHeader={({ section }) => (
        <View style={styles.dayHeader}>
          <T variant="label" color={Colors.text}>
            {formatDay(section.day)}
          </T>
          <T variant="caption">{relativeDays(section.day)}</T>
        </View>
      )}
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push(`/show/${item.show_id}`)} style={({ pressed }) => [styles.upcomingRow, pressed && { opacity: 0.8 }]}>
          <Poster path={item.poster_path} width={44} label={item.show_name} />
          <View style={{ flex: 1, gap: 2 }}>
            <T style={{ fontWeight: '700' }} numberOfLines={1}>
              {item.show_name}
            </T>
            <T variant="caption" numberOfLines={1}>
              {episodeCode(item.season, item.number)}
              {item.ep_name ? ` · ${item.ep_name}` : ''}
            </T>
          </View>
        </Pressable>
      )}
    />
  );
}

// ---------- All shows ----------

function AllShows({ refreshControl, bottom }: ListProps) {
  const { data, isLoading } = useMyShows();
  const { width } = useWindowDimensions();
  const columns = width > 600 ? 5 : 3;
  const itemWidth = (width - Spacing.lg * 2 - Spacing.md * (columns - 1)) / columns;

  if (isLoading) return <Loading />;
  if (!data?.length) return <NoShows />;

  return (
    <FlatList
      data={data}
      key={columns}
      numColumns={columns}
      keyExtractor={(item) => String(item.id)}
      refreshControl={refreshControl}
      columnWrapperStyle={{ gap: Spacing.md }}
      contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: bottom, gap: Spacing.lg }}
      renderItem={({ item }) => {
        const progress = item.aired ? item.watched / item.aired : 0;
        return (
          <Link href={`/show/${item.id}`} asChild>
            <Pressable
              style={{ width: itemWidth, gap: 6, opacity: item.archived ? 0.45 : 1 }}
              onLongPress={() => openTitleActions({ kind: 'tv', tmdb_id: item.id, name: item.name, poster_path: item.poster_path })}>
              <Poster path={item.poster_path} width={itemWidth} label={item.name} />
              <ProgressBar value={progress} />
              <T variant="caption" numberOfLines={1}>
                {item.watched}/{item.aired} · {item.name}
              </T>
            </Pressable>
          </Link>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  greeting: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm, marginBottom: -8, marginRight: Spacing.sm, zIndex: 1 },
  feature: {
    backgroundColor: Colors.caramel, borderColor: Colors.text, borderWidth: 2, borderBottomWidth: 5,
    borderRadius: Radius.lg, padding: Spacing.md,
  },
  still: { width: '100%', aspectRatio: 2, maxHeight: 300, borderRadius: Radius.md, backgroundColor: Colors.surfaceRaised },
  code: {
    position: 'absolute', left: 10, bottom: 10, color: Colors.background, backgroundColor: Colors.text,
    borderRadius: Radius.sm, paddingHorizontal: 9, paddingVertical: 4, fontWeight: '700', overflow: 'hidden',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
});
