import { tr } from '@/lib/i18n';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InLists } from '@/components/collection-card';
import { DetailHeader } from '@/components/detail-header';
import { RatingRow, WatchDetailsForm, WatchPrompt, askAboutWatch, feelingEmojis } from '@/components/marks';
import { SocialActions } from '@/components/social-actions';
import { Button, CheckButton, ErrorState, Icon, Loading, ProgressBar, T } from '@/components/ui';
import { WhereToWatch } from '@/components/where-to-watch';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { EpisodeRow, PastRun } from '@/lib/db';
import { episodeCode, formatDate, todayISO, year } from '@/lib/format';
import type { CastMember, FullShow } from '@/lib/tmdb';
import { unwatchedBefore } from '@/lib/progress';
import {
  useArchiveShow,
  useFollowShow,
  useLocalEpisodes,
  useLocalShow,
  usePastRuns,
  useRefreshShow,
  useRestartShow,
  useSetWatched,
  useTvDetails,
  useUnfollowShow,
} from '@/lib/queries';

export default function ShowScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const insets = useSafeAreaInsets();
  const tv = useTvDetails(id);
  const local = useLocalShow(id);
  const episodes = useLocalEpisodes(id);
  const pastRuns = usePastRuns(id);
  const follow = useFollowShow();

  const followed = !!local.data;
  const show = local.data ?? tv.data;
  const catalogEpisodes = useMemo(() => (tv.data ? catalogRows(tv.data) : []), [tv.data]);

  if (!show) {
    if (tv.error) return <ErrorState error={tv.error} />;
    return <Loading />;
  }

  const today = todayISO();
  const aired = (episodes.data ?? []).filter((e) => e.season > 0 && e.air_date && e.air_date <= today);
  const watchedCount = aired.filter((e) => e.watched_at).length;
  const firstAirDate = local.data?.first_air_date ?? tv.data?.first_air_date;

  const meta = [
    year(firstAirDate),
    tv.data?.networks?.[0]?.name ?? '',
    tv.data?.genres?.slice(0, 2).map((g) => g.name).join(', ') ?? '',
    show.status ?? '',
  ];

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerRight: followed
            ? () => <ShowMenu id={id} name={show.name} archived={!!local.data?.archived} hasWatched={(episodes.data ?? []).some((e) => e.watched_at)} />
            : undefined,
        }}
      />
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl }}>
        <DetailHeader backdrop={show.backdrop_path} poster={show.poster_path} title={show.name} meta={meta}>
          {followed ? (
            <View style={{ gap: 6 }}>
              <ProgressBar value={aired.length ? watchedCount / aired.length : 0} style={{ height: 3 }} />
              <T variant="caption">
                {watchedCount} {tr("of")} {aired.length} {tr("aired episodes watched")}
                {local.data?.archived ? tr(" · Archived") : ''}
              </T>
              {pastRuns.data && pastRuns.data.length > 0 ? <PastRuns runs={pastRuns.data} /> : null}
            </View>
          ) : (
            <Button
              title={tr("Add to my shows")}
              icon="plus"
              loading={follow.isPending}
              onPress={() =>
                follow.mutate(id, { onError: (e) => Alert.alert(tr("Could not add show"), e.message) })
              }
            />
          )}
          <SocialActions
            favorite={followed ? !!local.data?.favorited_at : null}
            title={{
              kind: 'tv',
              tmdb_id: id,
              name: show.name,
              poster_path: show.poster_path,
              backdrop_path: show.backdrop_path,
              year: firstAirDate ? Number(firstAirDate.slice(0, 4)) : null,
            }}
          />
          {followed ? <RatingRow kind="show" id={id} rating={local.data?.rating ?? null} /> : null}
          {show.overview ? <Overview text={show.overview} /> : null}
        </DetailHeader>
        <WhereToWatch kind="tv" id={id} />

        {episodes.data && episodes.data.length > 0 ? (
          <Seasons showId={id} episodes={episodes.data} cast={tv.data?.cast ?? []} />
        ) : catalogEpisodes.length > 0 ? (
          // Not followed yet: list the catalogue's episodes; checking one follows the show.
          <Seasons showId={id} episodes={catalogEpisodes} cast={tv.data?.cast ?? []} />
        ) : null}
        <InLists kind="tv" id={id} />
      </ScrollView>
      <WatchPrompt bottom={insets.bottom + Spacing.lg} />
    </View>
  );
}

/** The catalogue's episodes shaped like local rows, none watched, for a show not followed yet. */
function catalogRows(show: FullShow): EpisodeRow[] {
  return show.seasons
    .flatMap((s) => s.episodes ?? [])
    .map((e): EpisodeRow => ({
      id: e.id,
      show_id: show.id,
      season: e.season_number,
      number: e.episode_number,
      name: e.name,
      overview: e.overview,
      air_date: e.air_date || null,
      runtime: e.runtime,
      still_path: e.still_path,
      watched_at: null,
      reaction: null,
      platform: null,
      company: null,
      favorite_character: null,
    }))
    .sort((a, b) => a.season - b.season || a.number - b.number);
}

function Overview({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen(!open)}>
      <T color={Colors.textSecondary} numberOfLines={open ? undefined : 4}>
        {text}
      </T>
    </Pressable>
  );
}

/** The earlier times the show was watched, kept when it was started again. */
function PastRuns({ runs }: { runs: PastRun[] }) {
  return (
    <View style={{ gap: 2 }}>
      <T variant="caption" color={Colors.textSecondary} style={{ fontWeight: '600' }}>
        {runs.length === 1 ? tr("Watched once before") : tr("Watched {0} times before", runs.length)}
      </T>
      {runs.map((r) => (
        <T key={r.restarted_at} variant="caption" color={Colors.textMuted}>
          {tr("{0} episodes · {1} – {2}", r.episodes, formatDate(isoDay(r.first)), formatDate(isoDay(r.last)))}
        </T>
      ))}
    </View>
  );
}

/** A timestamp's local calendar day, in the YYYY-MM-DD form formatDate takes. */
function isoDay(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function ShowMenu({ id, name, archived, hasWatched }: { id: number; name: string; archived: boolean; hasWatched: boolean }) {
  const refresh = useRefreshShow();
  const archive = useArchiveShow();
  const unfollow = useUnfollowShow();
  const restart = useRestartShow();

  const actions = [
    { label: tr("Refresh episodes"), run: () => refresh.mutate(id, { onError: (e) => Alert.alert(tr("Refresh failed"), e.message) }) },
    ...(hasWatched
      ? [
          {
            label: tr("Watch again from the start"),
            run: () =>
              Alert.alert(tr("Watch {0} again?", name), tr("Every episode will be unchecked. This watch stays in your history, stats and cards."), [
                { text: tr("Cancel"), style: 'cancel' },
                {
                  text: tr("Start again"),
                  onPress: () => restart.mutate(id, { onError: (e) => Alert.alert(tr("Could not start again"), e.message) }),
                },
              ]),
          },
        ]
      : []),
    { label: archived ? tr("Unarchive") : tr("Archive (stop watching)"), run: () => archive.mutate({ id, archived: !archived }) },
    {
      label: tr("Remove show"),
      destructive: true,
      run: () =>
        Alert.alert(tr("Remove {0}?", name), tr("Your watch history for this show will be deleted."), [
          { text: tr("Cancel"), style: 'cancel' },
          {
            text: tr("Remove"),
            style: 'destructive',
            onPress: () => unfollow.mutate(id, { onSuccess: () => router.back() }),
          },
        ]),
    },
  ];

  const open = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: name,
          options: [...actions.map((a) => a.label), tr("Cancel")],
          destructiveButtonIndex: actions.findIndex((a) => a.destructive),
          cancelButtonIndex: actions.length,
          userInterfaceStyle: 'light',
        },
        (i) => actions[i]?.run()
      );
    } else {
      Alert.alert(name, undefined, [
        ...actions.map((a) => ({ text: a.label, onPress: a.run, style: a.destructive ? ('destructive' as const) : undefined })),
        { text: tr("Cancel"), style: 'cancel' },
      ]);
    }
  };

  return (
    <Pressable onPress={open} hitSlop={10} accessibilityLabel={tr("Show options")} style={styles.menuButton}>
      <Icon name="more" size={22} color={Colors.text} />
    </Pressable>
  );
}

function Seasons({ showId, episodes, cast }: { showId: number; episodes: EpisodeRow[]; cast: CastMember[] }) {
  const today = todayISO();
  const setWatched = useSetWatched();

  const seasons = useMemo(() => {
    const map = new Map<number, EpisodeRow[]>();
    for (const e of episodes) {
      const list = map.get(e.season) ?? [];
      list.push(e);
      map.set(e.season, list);
    }
    // Regular seasons first, specials (season 0) last.
    return [...map.entries()].sort(([a], [b]) => (a === 0 ? 1 : b === 0 ? -1 : a - b));
  }, [episodes]);

  // Open the season holding the next episode to watch.
  const nextSeason = episodes.find((e) => e.season > 0 && !e.watched_at && e.air_date && e.air_date <= today)?.season;
  const [open, setOpen] = useState<Set<number>>(() => new Set(nextSeason !== undefined ? [nextSeason] : []));

  const toggleOpen = (n: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  const mark = (eps: EpisodeRow[], watched: boolean) =>
    setWatched.mutate({ showId, episodeIds: eps.map((e) => e.id), watched });

  const markUpTo = (ep: EpisodeRow) => {
    const before = episodes.filter(
      (e) =>
        e.season > 0 &&
        !e.watched_at &&
        e.air_date &&
        e.air_date <= today &&
        (e.season < ep.season || (e.season === ep.season && e.number <= ep.number))
    );
    if (before.length === 0) return;
    Alert.alert(tr("Mark as watched"), tr("Mark {0} episode{1} up to {2} as watched?", before.length, before.length > 1 ? 's' : '', episodeCode(ep.season, ep.number)), [
      { text: tr("Cancel"), style: 'cancel' },
      { text: tr("Mark watched"), onPress: () => mark(before, true) },
    ]);
  };

  // Marking a season watched offers to mark the unwatched episodes of earlier seasons too.
  const markSeason = (n: number, unwatched: EpisodeRow[]) => {
    const earlier = unwatchedBefore(
      episodes.map((e) => ({ ...e, watched: !!e.watched_at })),
      n,
      today
    );
    if (n === 0 || earlier.length === 0) return mark(unwatched, true);
    const seasonsBefore = new Set(earlier.map((e) => e.season)).size;
    Alert.alert(
      tr("Mark season {0} as watched", n),
      tr("You also have {0} unwatched episode{1} in {2}. Mark {3} as watched too?", earlier.length, earlier.length > 1 ? 's' : '', seasonsBefore > 1 ? tr("{0} earlier seasons", seasonsBefore) : tr("an earlier season"), seasonsBefore > 1 ? 'them' : 'it'),
      [
        { text: tr("Cancel"), style: 'cancel' },
        { text: tr("Only season {0}", n), onPress: () => mark(unwatched, true) },
        { text: tr("Seasons 1–{0}", n), onPress: () => mark([...earlier, ...unwatched], true) },
      ]
    );
  };

  return (
    <View style={{ padding: Spacing.lg, gap: Spacing.sm }}>
      <T variant="section">{tr("Episodes")}</T>
      <T variant="caption" color={Colors.textMuted}>
        {tr("Tip: long-press an episode’s check to mark everything before it as watched.")}
      </T>
      {seasons.map(([n, eps]) => {
        const airedEps = eps.filter((e) => e.air_date && e.air_date <= today);
        const watched = airedEps.filter((e) => e.watched_at).length;
        const complete = airedEps.length > 0 && watched === airedEps.length;
        const isOpen = open.has(n);
        return (
          <View key={n} style={styles.season}>
            <Pressable style={styles.seasonHeader} onPress={() => toggleOpen(n)}>
              <View style={{ transform: [{ rotate: isOpen ? '0deg' : '-90deg' }] }}>
                <Icon name="chevronDown" size={14} color={Colors.textSecondary} />
              </View>
              <T style={{ flex: 1, fontWeight: '700' }}>{n === 0 ? tr("Specials") : tr("Season {0}", n)}</T>
              <T variant="caption">
                {watched}/{airedEps.length}
              </T>
              {airedEps.length > 0 ? (
                <CheckButton
                  checked={complete}
                  size={26}
                  onPress={() =>
                    complete
                      ? mark(airedEps, false)
                      : markSeason(
                          n,
                          airedEps.filter((e) => !e.watched_at)
                        )
                  }
                />
              ) : null}
            </Pressable>
            {isOpen
              ? eps.map((ep) => (
                  <EpisodeItem
                    key={ep.id}
                    ep={ep}
                    today={today}
                    cast={cast}
                    onToggle={() =>
                      setWatched.mutate(
                        { showId, episodeIds: [ep.id], watched: !ep.watched_at },
                        { onSuccess: () => (ep.watched_at ? undefined : askAboutWatch('episode', ep.id, episodeCode(ep.season, ep.number))) }
                      )
                    }
                    onLongPress={() => markUpTo(ep)}
                  />
                ))
              : null}
          </View>
        );
      })}
    </View>
  );
}

function EpisodeItem({
  ep,
  today,
  cast,
  onToggle,
  onLongPress,
}: {
  ep: EpisodeRow;
  today: string;
  cast: CastMember[];
  onToggle: () => void;
  onLongPress: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isAired = !!ep.air_date && ep.air_date <= today;
  const feelings = feelingEmojis(ep.reaction);
  return (
    <Pressable style={styles.episode} onPress={() => setExpanded(!expanded)}>
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontWeight: '600' }} color={ep.watched_at ? Colors.textSecondary : Colors.text} numberOfLines={expanded ? undefined : 1}>
          <T color={Colors.accent} style={{ fontWeight: '700' }}>
            {ep.number}.{' '}
          </T>
          {ep.name || tr("Episode {0}", ep.number)}
        </T>
        <T variant="caption" color={Colors.textMuted}>
          {formatDate(ep.air_date)}
        </T>
        {expanded && ep.overview ? (
          <T variant="caption" style={{ marginTop: 4 }}>
            {ep.overview}
          </T>
        ) : null}
        {expanded && ep.watched_at ? (
          <View style={{ marginTop: Spacing.sm }}>
            <WatchDetailsForm kind="episode" id={ep.id} details={ep} cast={cast} />
          </View>
        ) : null}
      </View>
      {feelings && !expanded ? (
        <T style={{ fontSize: 18 }} accessibilityLabel={tr("Your feelings")}>
          {feelings}
        </T>
      ) : null}
      {isAired ? (
        <CheckButton checked={!!ep.watched_at} onPress={onToggle} onLongPress={onLongPress} />
      ) : (
        <View style={styles.soon}>
          <T variant="caption" style={{ fontSize: 11, fontWeight: '700' }}>
            {tr("SOON")}
          </T>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menuButton: { padding: 4 },
  season: { backgroundColor: Colors.surface, borderRadius: Radius.lg, overflow: 'hidden' },
  seasonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
  },
  episode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  soon: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.sm, backgroundColor: Colors.surfaceRaised },
});
