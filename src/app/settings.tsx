import { LanguagePicker } from '@/components/language-picker';
import { tr, locale, countNoun as n } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { ReminderSettings } from '@/components/reminder-settings';
import { Button, HeaderClose, Icon, T } from '@/components/ui';
import { sitePage } from '@/constants/site';
import { Colors, Spacing } from '@/constants/theme';
import { syncNow } from '@/lib/cloud';
import { backedUpCounts, pendingChanges, useSyncStatus } from '@/lib/history';
import { useRefreshAll } from '@/lib/queries';
import { useDeleteAccount, useMyProfile, useSignOut, useUpdateProfile } from '@/lib/social';
import { supabaseConfigured, useSession } from '@/lib/supabase';
import { TMDB_LOGO, TMDB_NOTICE } from '@/lib/tmdb';
import { countryName, getChosenCountry, useWatchCountries, useWatchCountry } from '@/lib/watch-providers';


function ago(time: number) {
  const minutes = Math.round((Date.now() - time) / 60_000);
  if (minutes < 1) return tr("just now");
  if (minutes < 60) return tr("{0} min ago", minutes);
  const hours = Math.round(minutes / 60);
  return hours < 24 ? tr("{0} h ago", hours) : new Date(time).toLocaleDateString(locale());
}

function Backup() {
  const status = useSyncStatus();
  const [syncing, setSyncing] = useState(false);
  // Re-read after each sync: lastSyncedAt is part of the key.
  const counts = useQuery({ queryKey: ['cloud', 'backup', status.lastSyncedAt], queryFn: backedUpCounts });
  const pending = useQuery({ queryKey: ['db', 'pending', status.lastSyncedAt, status.running], queryFn: pendingChanges });

  const lines: string[] = [];
  if (counts.data) {
    lines.push(
      tr("{0}, {1} and {2} backed up.", n(counts.data.episodes, 'episode'), n(counts.data.shows, 'show'), n(counts.data.movies, 'movie'))
    );
  }
  if (status.running) lines.push(tr("Syncing…"));
  else if (status.lastSyncedAt) lines.push(tr("Last synced {0}.", ago(status.lastSyncedAt)));
  if (pending.data) lines.push(tr("{0} waiting to upload.", n(pending.data, 'change')));

  return (
    <View style={styles.group}>
      <T variant="label">{tr("Backup")}</T>
      <T variant="caption">
        {tr("Everything you watch is saved to your account, so a new phone or a reinstall gets it all back when you sign in.")}
      </T>
      {lines.map((line) => (
        <T key={line} variant="caption" color={Colors.text}>
          {line}
        </T>
      ))}
      {status.error && !status.running ? (
        <T variant="caption" color={Colors.danger}>
          {tr("Last sync failed:")} {status.error}
        </T>
      ) : null}
      <Button
        title={tr("Sync now")}
        icon="refresh"
        kind="secondary"
        loading={syncing || status.running}
        onPress={async () => {
          setSyncing(true);
          try {
            await syncNow();
          } catch (e) {
            Alert.alert(tr("Sync failed"), e instanceof Error ? e.message : String(e));
          } finally {
            setSyncing(false);
          }
        }}
      />
    </View>
  );
}

/** Sign-in and privacy: the password, whether the watchlist is public, signing out and deleting the account. Only when signed in. */
function Account() {
  const { session } = useSession();
  const { data: profile } = useMyProfile();
  const update = useUpdateProfile();
  const signOut = useSignOut();
  const deleteAccount = useDeleteAccount();

  const confirmDelete = () =>
    Alert.alert(
      tr("Delete your account?"),
      tr("Your profile, friends, recommendations, cards and backed-up history are deleted from our servers for good. The shows and movies on this phone stay here."),
      [
        { text: tr("Cancel"), style: 'cancel' },
        {
          text: tr("Delete account"),
          style: 'destructive',
          onPress: () =>
            deleteAccount.mutate(undefined, {
              onSuccess: deleted => {
                if (deleted) Alert.alert(tr("Account deleted"), tr("Your account and everything saved with it are gone."));
              },
              onError: (e) => Alert.alert(tr("Could not delete your account"), e.message),
            }),
        },
      ]
    );

  if (!supabaseConfigured || !session) return null;

  return (
    <View style={styles.group}>
      <T variant="label">{tr("Account")}</T>
      <View style={styles.switchRow}>
        <Icon name="globe" size={18} color={Colors.textSecondary} />
        <View style={{ flex: 1 }}>
          <T>{tr("Public watchlist")}</T>
          <T variant="caption">{tr("Show your watchlist on your profile")}</T>
        </View>
        <Switch
          value={!!profile?.watchlist_public}
          disabled={!profile || update.isPending}
          onValueChange={(v) => update.mutate({ watchlist_public: v })}
          trackColor={{ true: Colors.accent }}
        />
      </View>
      <T variant="caption">{tr("Set a password to sign in without waiting for an email code.")}</T>
      <Button title={tr("Password")} icon="lock" kind="secondary" onPress={() => router.push('/password')} />
      <Button
        title={tr("Sign out")}
        icon="signOut"
        kind="ghost"
        loading={signOut.isPending}
        onPress={() =>
          Alert.alert(tr("Sign out?"), tr("Your shows and movies stay on this phone."), [
            { text: tr("Cancel"), style: 'cancel' },
            { text: tr("Sign out"), style: 'destructive', onPress: () => signOut.mutate() },
          ])
        }
      />
      <Button title={tr("Delete account")} kind="ghost" loading={deleteAccount.isPending} onPress={confirmDelete} />
    </View>
  );
}

function WatchCountry() {
  const country = useWatchCountry();
  const countries = useWatchCountries();
  const name = countryName(country, countries.data);
  return (
    <View style={styles.group}>
      <T variant="label">{tr("Where to watch")}</T>
      <T variant="caption">{tr("Title pages show the streaming, rental and purchase services available in this country.")}</T>
      <T variant="caption" color={Colors.text}>
        {name}
        {getChosenCountry() === null ? tr(" (your phone’s region)") : ''}
      </T>
      <Button title={tr("Change country")} icon="globe" kind="secondary" onPress={() => router.push('/country')} />
    </View>
  );
}

/** The credits TMDB's terms of use and the watch provider data ask for. */
function About() {
  return (
    <View style={styles.group}>
      <T variant="label">{tr("About")}</T>
      <Image source={{ uri: TMDB_LOGO }} style={styles.tmdbLogo} contentFit="contain" accessibilityLabel="TMDB" />
      <T variant="caption">{TMDB_NOTICE} {tr("Show and movie information, images and cast come from TMDB.")}</T>
      <T variant="caption">{tr("Where to watch: streaming, rental and purchase availability data from JustWatch.")}</T>
      <View style={{ flexDirection: 'row', gap: Spacing.md }}>
        <Button title={tr("Privacy policy")} kind="ghost" style={{ flex: 1 }} onPress={() => WebBrowser.openBrowserAsync(sitePage('privacy'))} />
        <Button title={tr("Help & contact")} kind="ghost" style={{ flex: 1 }} onPress={() => WebBrowser.openBrowserAsync(sitePage('support'))} />
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const refreshAll = useRefreshAll();

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
      <Stack.Screen
        options={{
          headerRight: () => <HeaderClose />,
        }}
      />
      <LanguagePicker />
      <Account />
      <Backup />
      <ReminderSettings />
      <WatchCountry />
      <View style={styles.group}>
        <T variant="label">{tr("Data")}</T>
        <T variant="caption">{tr("Re-download episode lists and air dates for every show you follow.")}</T>
        <Button
          title={tr("Refresh all shows")}
          icon="refresh"
          kind="secondary"
          loading={refreshAll.isPending}
          onPress={() =>
            refreshAll.mutate(true, {
              onSuccess: (count) => Alert.alert(tr("Done"), tr("{0} show{1} refreshed.", count, count === 1 ? '' : 's')),
              onError: (e) => Alert.alert(tr("Refresh failed"), e.message),
            })
          }
        />
      </View>
      <View style={styles.group}>
        <T variant="label">{tr("Import")}</T>
        <T variant="caption">{tr("Bring the shows, episodes and movies you tracked on TV Time or Trakt, with their dates.")}</T>
        <Button title={tr("Import history")} icon="inbox" kind="secondary" onPress={() => router.push('/import')} />
      </View>
      <About />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.lg, gap: Spacing.xl },
  group: { gap: Spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.xs },
  tmdbLogo: { width: 120, height: 16, marginVertical: Spacing.xs },
});
