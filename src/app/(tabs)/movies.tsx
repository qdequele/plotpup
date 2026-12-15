import { tr } from '@/lib/i18n';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View, useWindowDimensions } from 'react-native';

import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { Pup } from '@/components/pup';
import { openTitleActions } from '@/components/title-actions';
import { Button, EmptyState, Loading, Poster, ScreenTitle, Segmented, T, useTabInsets } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { MovieRow } from '@/lib/db';
import { year } from '@/lib/format';
import { useMyMovies } from '@/lib/queries';

type Tab = 'watchlist' | 'watched';

export default function MoviesScreen() {
  const insets = useTabInsets();
  const [tab, setTab] = useState<Tab>('watchlist');
  const { data, isLoading } = useMyMovies(tab);
  const { width } = useWindowDimensions();
  const columns = width > 600 ? 5 : 3;
  const itemWidth = (width - Spacing.lg * 2 - Spacing.md * (columns - 1)) / columns;

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ScreenTitle title={tr("Movies")} />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { key: 'watchlist', label: tr("Watchlist") },
          { key: 'watched', label: tr("Watched") },
        ]}
      />
      {isLoading ? (
        <Loading />
      ) : !data?.length ? (
        tab === 'watchlist' ? (
          <EmptyState
            icon="bookmark"
            title={tr("Your watchlist is empty")}
            message={tr("Save the movies you want to see and they'll wait for you here.")}
            action={<Button title={tr("Discover movies")} icon="search" onPress={() => router.navigate('/discover')} />}
          />
        ) : (
          <EmptyState icon="popcorn" title={tr("No movies watched yet")} message={tr("Mark a movie as watched to start your collection.")} />
        )
      ) : (
        <FlatList
          data={data}
          ListHeaderComponent={tab === 'watchlist' ? <PupPick movies={data} /> : undefined}
          ListHeaderComponentStyle={{ marginBottom: tab === 'watchlist' ? Spacing.md : 0 }}
          key={columns}
          numColumns={columns}
          keyExtractor={(m) => String(m.id)}
          columnWrapperStyle={{ gap: Spacing.md }}
          contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: insets.bottom, gap: Spacing.lg }}
          renderItem={({ item }) => (
            <Link href={`/movie/${item.id}`} asChild>
              <Pressable
                style={{ width: itemWidth, gap: 4 }}
                onLongPress={() => openTitleActions({ kind: 'movie', tmdb_id: item.id, name: item.title, poster_path: item.poster_path })}>
                <Poster path={item.poster_path} width={itemWidth} label={item.title} />
                <T variant="caption" numberOfLines={1}>
                  {item.title}
                  {item.release_date ? ` (${year(item.release_date)})` : ''}
                </T>
              </Pressable>
            </Link>
          )}
        />
      )}
    </View>
  );
}

/** Reroll without repeating the current pick or changing the watchlist. */
function PupPick({ movies }: { movies: MovieRow[] }) {
  const [pickedId, setPickedId] = useState<number>();
  const reduced = useReducedMotion();
  const pick = movies.find((movie) => movie.id === pickedId);

  function choose() {
    const pool = pick ? movies.filter((movie) => movie.id !== pick.id) : movies;
    if (pool.length) setPickedId(pool[Math.floor(Math.random() * pool.length)].id);
  }

  return (
    <View style={{ gap: Spacing.md }}>
      {pick && (
        <Animated.View key={pick.id} entering={reduced ? undefined : FadeInDown.springify().damping(14)}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/movie/${pick.id}`)}
            style={{
              flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md,
              backgroundColor: Colors.caramel, borderRadius: Radius.lg, borderColor: Colors.text,
              borderWidth: 2, borderBottomWidth: 5,
            }}>
            <Poster path={pick.poster_path} label={pick.title} width={90} />
            <View style={{ flex: 1, gap: Spacing.xs }}>
              <Pup size={60} cheers={1} />
              <T variant="heading" numberOfLines={3}>{pick.title}</T>
              <T style={{ fontWeight: '600' }}>{tr("View movie →")}</T>
            </View>
          </Pressable>
        </Animated.View>
      )}
      {(!pick || movies.length > 1) && (
        <Button title={pick ? tr("Pick another movie") : tr("Let Pup pick tonight")} icon="paw" onPress={choose} />
      )}
    </View>
  );
}
