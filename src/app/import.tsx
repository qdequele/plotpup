import { tr, locale, countNoun as n } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { File } from 'expo-file-system';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';

import { Button, ProgressBar, T } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { pendingChanges, useSyncStatus } from '@/lib/history';
import { applyImport, type ImportResult } from '@/lib/import/apply';
import { matchImport, type ImportPlan } from '@/lib/import/match';
import { parseExport, readExportFiles } from '@/lib/import/read';
import { invalidateDb } from '@/lib/queries';
import { getSession } from '@/lib/supabase';

type Step = { label: string; done: number; total: number };
type Phase =
  | { name: 'idle' }
  | { name: 'reading'; step: Step }
  | { name: 'preview'; plan: ImportPlan }
  | { name: 'importing'; plan: ImportPlan; step: Step }
  | { name: 'done'; plan: ImportPlan; result: ImportResult };

const SOURCE = { tvtime: 'TV Time', trakt: 'Trakt' } as const;
const MAX_LISTED = 30;

/** Lets the next frame paint before heavy work (unzipping, parsing) starts. */
const nextFrame = () => new Promise((r) => setTimeout(r, 50));

/** Brings followed shows, watched episodes and movies over from a TV Time or Trakt export. */
export default function ImportScreen() {
  const [phase, setPhase] = useState<Phase>({ name: 'idle' });
  const busy = phase.name === 'reading' || phase.name === 'importing';

  const choose = async () => {
    const picked = await File.pickFileAsync({
      multipleFiles: true,
      mimeTypes: ['application/zip', 'text/csv', 'text/comma-separated-values', 'application/json'],
    });
    if (picked.canceled) return;
    setPhase({ name: 'reading', step: { label: tr("Reading the export"), done: 0, total: 0 } });
    try {
      await nextFrame();
      const files = await readExportFiles(picked.result.map((f) => ({ name: f.name, bytes: () => f.bytes() })));
      const data = parseExport(files);
      const plan = await matchImport(data, (label, done, total) => setPhase({ name: 'reading', step: { label, done, total } }));
      setPhase({ name: 'preview', plan });
    } catch (e) {
      setPhase({ name: 'idle' });
      Alert.alert(tr("Could not read this export"), e instanceof Error ? e.message : String(e));
    }
  };

  const start = async (plan: ImportPlan) => {
    setPhase({ name: 'importing', plan, step: { label: tr("Starting"), done: 0, total: 0 } });
    try {
      const result = await applyImport(plan, (label, done, total) => setPhase({ name: 'importing', plan, step: { label, done, total } }));
      setPhase({ name: 'done', plan, result });
    } catch (e) {
      setPhase({ name: 'preview', plan });
      Alert.alert(tr("Import stopped"), tr("{0}\n\nWhat was added so far stays; importing again skips it.", e instanceof Error ? e.message : String(e)));
    } finally {
      invalidateDb(); // re-read the library and upload the changes
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: tr("Import history"), gestureEnabled: !busy, headerBackVisible: !busy }} />
      {phase.name === 'idle' ? <Intro onChoose={choose} /> : null}
      {phase.name === 'reading' || phase.name === 'importing' ? <Working step={phase.step} /> : null}
      {phase.name === 'preview' ? <Preview plan={phase.plan} onImport={() => start(phase.plan)} onChoose={choose} /> : null}
      {phase.name === 'done' ? <Done plan={phase.plan} result={phase.result} /> : null}
    </ScrollView>
  );
}

function Intro({ onChoose }: { onChoose: () => void }) {
  return (
    <>
      <View style={styles.group}>
        <T variant="section">{tr("Bring your history")}</T>
        <T>
          {tr("Moving from TV Time or Trakt? Import the shows you follow, every episode you watched and your movies, with the dates you watched them.")}
        </T>
      </View>
      <View style={styles.group}>
        <T variant="label">TV Time</T>
        <T variant="caption">{tr("The zip TV Time sends when you request a copy of your data. Pick the zip, or the CSV files inside it.")}</T>
      </View>
      <View style={styles.group}>
        <T variant="label">Trakt</T>
        <T variant="caption">{tr("The zip from Trakt's data export, or the JSON files of your history, watched list and watchlist.")}</T>
      </View>
      <Button title={tr("Choose export")} icon="plus" onPress={onChoose} />
      <T variant="caption">
        {tr("Nothing is replaced: what you already track here stays as it is. You see what was found before anything is added.")}
      </T>
    </>
  );
}

function Working({ step }: { step: Step }) {
  return (
    <View style={styles.working}>
      <ActivityIndicator color={Colors.accent} />
      <T>
        {step.label}
        {step.total > 0 ? tr(" · {0} of {1}", step.done.toLocaleString(locale()), step.total.toLocaleString(locale())) : '…'}
      </T>
      {step.total > 0 ? <ProgressBar value={step.done / step.total} style={{ alignSelf: 'stretch' }} /> : null}
      <T variant="caption">{tr("Keep PlotPup open until this finishes.")}</T>
    </View>
  );
}

function Counts({ items }: { items: [string, number][] }) {
  return (
    <View style={styles.counts}>
      {items.map(([label, value]) => (
        <View key={label} style={styles.count}>
          <T variant="title">{value.toLocaleString(locale())}</T>
          <T variant="caption">{label}</T>
        </View>
      ))}
    </View>
  );
}

function List({ title, names }: { title: string; names: string[] }) {
  if (names.length === 0) return null;
  const more = names.length - MAX_LISTED;
  return (
    <View style={styles.group}>
      <T variant="label">{title}</T>
      {names.slice(0, MAX_LISTED).map((name, i) => (
        <T key={`${name}-${i}`} variant="caption" color={Colors.text}>
          {name}
        </T>
      ))}
      {more > 0 ? <T variant="caption">{tr("and")} {n(more, 'other')}</T> : null}
    </View>
  );
}

function Preview({ plan, onImport, onChoose }: { plan: ImportPlan; onImport: () => void; onChoose: () => void }) {
  const unmatchedShowEpisodes = plan.unmatchedShows.reduce((sum, s) => sum + s.episodes, 0);
  const skipped = plan.unmatchedShows.length + plan.unmatchedMovies.length;
  const nothing = plan.shows.length + plan.episodes.length + plan.movies.length === 0;
  return (
    <>
      <View style={styles.group}>
        <T variant="section">{SOURCE[plan.source]} {tr("export")}</T>
        <T variant="caption">
          {tr("Found")} {n(plan.found.shows, 'show')}, {n(plan.found.episodes, 'watched episode')} {tr("and")} {n(plan.found.movies, 'movie')}.
        </T>
      </View>
      <View style={styles.group}>
        <T variant="label">{tr("Ready to import")}</T>
        <Counts items={[[tr("shows"), plan.shows.length], [tr("episodes"), plan.episodes.length], [tr("movies"), plan.movies.length]]} />
      </View>
      {skipped > 0 || plan.unmatchedEpisodes > 0 ? (
        <View style={styles.group}>
          <T variant="label">{tr("Not found in the catalogue")}</T>
          <T variant="caption">
            {[
              plan.unmatchedShows.length ? `${n(plan.unmatchedShows.length, 'show')} (${n(unmatchedShowEpisodes, 'episode')})` : null,
              plan.unmatchedMovies.length ? n(plan.unmatchedMovies.length, 'movie') : null,
              plan.unmatchedEpisodes ? tr("{0} of shows that were found", n(plan.unmatchedEpisodes, 'episode')) : null,
            ]
              .filter(Boolean)
              .join(', ')}{' '}
            {tr("will be left out. You can add them by hand later.")}
          </T>
        </View>
      ) : null}
      <List
        title={tr("Shows left out")}
        names={plan.unmatchedShows.map((s) => `${s.name}${s.year ? ` (${s.year})` : ''}${s.episodes ? ` · ${n(s.episodes, 'episode')}` : ''}`)}
      />
      <List title={tr("Movies left out")} names={plan.unmatchedMovies.map((m) => `${m.name}${m.year ? ` (${m.year})` : ''}`)} />
      <List title={tr("Notes")} names={plan.notes} />
      <Button title={tr("Import")} icon="check" onPress={onImport} disabled={nothing} />
      <Button title={tr("Choose another file")} kind="ghost" onPress={onChoose} />
    </>
  );
}

function Done({ plan, result }: { plan: ImportPlan; result: ImportResult }) {
  const status = useSyncStatus();
  const signedIn = !!getSession();
  const pending = useQuery({
    queryKey: ['db', 'pending', 'import', status.lastSyncedAt, status.running],
    queryFn: pendingChanges,
    refetchInterval: 2000,
  });
  return (
    <>
      <View style={styles.group}>
        <T variant="section">{tr("Imported from")} {SOURCE[plan.source]}</T>
        <Counts items={[[tr("shows"), result.showsAdded], [tr("episodes"), result.episodesAdded], [tr("movies"), result.moviesAdded]]} />
        {result.alreadyThere > 0 ? <T variant="caption">{n(result.alreadyThere, 'item')} {tr("you already had here were kept as they were.")}</T> : null}
        {result.failedShows.length > 0 ? (
          <T variant="caption" color={Colors.danger}>
            {tr("Could not load")} {result.failedShows.join(', ')} {tr("from the catalogue: their episodes were left out. Importing again retries them.")}
          </T>
        ) : null}
      </View>
      {signedIn ? (
        <View style={styles.group}>
          <T variant="label">{tr("Backup")}</T>
          <T variant="caption" color={Colors.text}>
            {status.running
              ? tr("Uploading to your account…")
              : pending.data
                ? tr("{0} waiting to upload.", n(pending.data, 'change'))
                : tr("Everything is saved to your account.")}
          </T>
          {status.error && !status.running ? (
            <T variant="caption" color={Colors.danger}>
              {tr("Last sync failed:")} {status.error}
            </T>
          ) : null}
        </View>
      ) : null}
      <Button title={tr("Done")} onPress={() => router.back()} />
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.lg, gap: Spacing.xl },
  group: { gap: Spacing.sm },
  working: { alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.xxl },
  counts: { flexDirection: 'row', gap: Spacing.sm },
  count: { flex: 1, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.surface, gap: Spacing.xs },
});
