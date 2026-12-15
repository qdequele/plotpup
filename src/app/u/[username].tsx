import { tr } from '@/lib/i18n';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { ActionSheetIOS, Alert, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardRow } from '@/components/card-row';
import { TitleRow } from '@/components/title-row';
import { Button, EmptyState, ErrorState, Icon, Loading, T, Viewfinder } from '@/components/ui';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import type { Card } from '@/lib/badges';
import type { ReportReason } from '@/lib/cloud';
import { useBlockAction, useBlocked, useFriendAction, useFriendships, usePublicProfile, useReport } from '@/lib/social';
import { useSession } from '@/lib/supabase';

export default function PublicProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const { data, error, isLoading } = usePublicProfile(username);
  const { data: blockedIds } = useBlocked();

  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;
  if (!data) return <EmptyState icon="person" title={tr("No such profile")} message={tr("Nobody is called @{0}.", username)} />;

  const { profile } = data;
  const isMe = session?.user.id === profile.id;
  const blocked = !!blockedIds?.includes(profile.id);
  const shows = data.favorites.filter((t) => t.kind === 'tv');
  const movies = data.favorites.filter((t) => t.kind === 'movie');
  const cards: Card[] = (data.badges ?? []).map((b) => ({ ...b.card, earnedAt: Date.parse(b.earned_at), value: 1, target: 1 }));
  const nothing = cards.length + data.favorites.length + data.watching.length + data.recent.length + data.watchlist.length === 0;

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxl, gap: Spacing.xl }}>
      <Stack.Screen
        options={{
          title: `@${profile.username}`,
          headerRight:
            session && !isMe ? () => <PersonMenu id={profile.id} name={`@${profile.username}`} blocked={blocked} /> : undefined,
        }}
      />
      <View style={styles.header}>
        <Viewfinder size={68} color={Colors.textSecondary}>
          <T style={styles.initial}>{(profile.display_name || profile.username || '?').slice(0, 1).toUpperCase()}</T>
        </Viewfinder>
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="title">{profile.display_name || profile.username}</T>
          <T variant="caption">@{profile.username}</T>
        </View>
      </View>
      {profile.bio ? (
        <T color={Colors.textSecondary} style={{ paddingHorizontal: Spacing.lg }}>
          {profile.bio}
        </T>
      ) : null}

      <View style={{ paddingHorizontal: Spacing.lg }}>
        {isMe ? (
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <Button title={tr("Edit profile")} kind="secondary" style={{ flex: 1 }} onPress={() => router.push('/profile-edit')} />
            <Button
              title={tr("Share")}
              kind="ghost"
              style={{ flex: 1 }}
              onPress={() => Share.share({ message: tr("My shows and movies on PlotPup: @{0}", profile.username) })}
            />
          </View>
        ) : session && blocked ? (
          <BlockedNotice id={profile.id} />
        ) : session ? (
          <FriendButton userId={profile.id} />
        ) : null}
      </View>

      <CardRow cards={cards} user={isMe ? undefined : profile.username ?? undefined} />
      <TitleRow title={tr("Favourite shows")} items={shows} ranked />
      <TitleRow title={tr("Favourite movies")} items={movies} ranked />
      <TitleRow title={tr("Watching now")} items={data.watching} />
      <TitleRow title={tr("Recently watched")} items={data.recent} />
      <TitleRow title={tr("Watchlist")} items={data.watchlist} />
      {nothing ? (
        <T variant="caption" style={{ textAlign: 'center', paddingHorizontal: Spacing.xl }}>
          {isMe ? tr("Follow shows or mark movies as watched, and they will show up here.") : tr("Nothing to show yet.")}
        </T>
      ) : null}
    </ScrollView>
  );
}

const REASONS: { reason: ReportReason; label: string }[] = [
  { reason: 'spam', get label() { return tr("Spam"); } },
  { reason: 'harassment', get label() { return tr("Harassment or bullying"); } },
  { reason: 'inappropriate', get label() { return tr("Offensive name, bio or message"); } },
  { reason: 'impersonation', get label() { return tr("Pretending to be someone else"); } },
  { reason: 'other', get label() { return tr("Something else"); } },
];

/** iOS action sheet, or an alert with buttons elsewhere. */
function choose(title: string, options: { label: string; destructive?: boolean; run: () => void }[], message?: string) {
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        message,
        options: [...options.map((o) => o.label), tr("Cancel")],
        destructiveButtonIndex: options.flatMap((o, i) => (o.destructive ? [i] : [])),
        cancelButtonIndex: options.length,
        userInterfaceStyle: 'light',
      },
      (i) => options[i]?.run()
    );
  } else {
    Alert.alert(title, message, [
      ...options.map((o) => ({ text: o.label, onPress: o.run, style: o.destructive ? ('destructive' as const) : undefined })),
      { text: tr("Cancel"), style: 'cancel' },
    ]);
  }
}

/** Report or block someone: what App Review asks of an app where people can find and message each other. */
function PersonMenu({ id, name, blocked }: { id: string; name: string; blocked: boolean }) {
  const block = useBlockAction();
  const report = useReport();
  const fail = (e: Error) => Alert.alert(tr("Something went wrong"), e.message);

  const askBlock = () =>
    Alert.alert(tr("Block {0}?", name), tr("You won’t be friends anymore, and neither of you can send the other a request or a recommendation."), [
      { text: tr("Cancel"), style: 'cancel' },
      { text: tr("Block"), style: 'destructive', onPress: () => block.mutate({ action: 'block', id }, { onError: fail }) },
    ]);

  const askReport = () =>
    choose(
      tr("Report {0}", name),
      REASONS.map((r) => ({
        label: r.label,
        run: () =>
          report.mutate(
            { id, reason: r.reason },
            {
              onError: fail,
              onSuccess: () =>
                Alert.alert(tr("Thanks, we’ll look into it"), tr("Reports are reviewed within 24 hours. Do you also want to block them?"), [
                  { text: tr("Not now"), style: 'cancel' },
                  { text: tr("Block"), style: 'destructive', onPress: () => block.mutate({ action: 'block', id }, { onError: fail }) },
                ]),
            }
          ),
      })),
      tr("Why are you reporting this profile?")
    );

  const open = () =>
    choose(name, [
      { label: tr("Report"), run: askReport },
      blocked
        ? { label: tr("Unblock"), run: () => block.mutate({ action: 'unblock', id }, { onError: fail }) }
        : { label: tr("Block"), destructive: true, run: askBlock },
    ]);

  return (
    <Pressable onPress={open} hitSlop={10} accessibilityLabel={tr("Profile options")} style={{ padding: Spacing.xs }}>
      <Icon name="more" size={22} color={Colors.text} />
    </Pressable>
  );
}

function BlockedNotice({ id }: { id: string }) {
  const block = useBlockAction();
  return (
    <View style={{ gap: Spacing.sm }}>
      <T variant="caption">{tr("You blocked this person. They can’t send you friend requests or recommendations.")}</T>
      <Button
        title={tr("Unblock")}
        kind="secondary"
        loading={block.isPending}
        onPress={() => block.mutate({ action: 'unblock', id }, { onError: (e) => Alert.alert(tr("Something went wrong"), e.message) })}
      />
    </View>
  );
}

function FriendButton({ userId }: { userId: string }) {
  const { data: friendships } = useFriendships();
  const action = useFriendAction();
  const f = friendships?.find((x) => x.other.id === userId);
  const run = (a: 'add' | 'accept' | 'remove') =>
    action.mutate({ action: a, id: userId }, { onError: (e) => Alert.alert(tr("Something went wrong"), e.message) });

  if (!f) return <Button title={tr("Add friend")} icon="plus" loading={action.isPending} onPress={() => run('add')} />;
  if (f.status === 'accepted') {
    return (
      <Button
        title={tr("Friends")}
        icon="check"
        kind="secondary"
        onPress={() =>
          Alert.alert(tr("Remove friend?"), undefined, [
            { text: tr("Cancel"), style: 'cancel' },
            { text: tr("Remove"), style: 'destructive', onPress: () => run('remove') },
          ])
        }
      />
    );
  }
  if (f.incoming) return <Button title={tr("Accept friend request")} loading={action.isPending} onPress={() => run('accept')} />;
  return <Button title={tr("Request sent")} kind="ghost" loading={action.isPending} onPress={() => run('remove')} />;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },
  initial: { fontFamily: Fonts.display, fontSize: 40, lineHeight: 44, color: Colors.accent },
});
