import { tr } from '@/lib/i18n';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Field, HeaderClose, Loading, T, closeModal } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { setPassword } from '@/lib/cloud';
import { useSession } from '@/lib/supabase';

const MIN_LENGTH = 8;

/** Sets or changes the password of the signed-in account, so it can sign in without an emailed code. */
export default function PasswordScreen() {
  const { session, loading } = useSession();
  const [password, setPasswordText] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading />;
  if (!session) {
    return (
      <View style={styles.container}>
        <T variant="caption">{tr("Sign in first to set a password.")}</T>
      </View>
    );
  }

  const tooShort = password.length < MIN_LENGTH;
  const mismatch = confirm.length > 0 && confirm !== password;

  const save = async () => {
    setBusy(true);
    try {
      await setPassword(password);
      Alert.alert(tr("Password set"), tr("Next time, choose \"Sign in with a password\"."), [{ text: 'OK', onPress: closeModal }]);
    } catch (e) {
      Alert.alert(tr("Could not set the password"), (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
      <Stack.Screen options={{ title: tr("Password"), headerRight: () => <HeaderClose /> }} />
      <View style={styles.group}>
        <T variant="label">{tr("Email")}</T>
        {/* Read-only, so the system password manager saves the new password under this account. */}
        <Field value={session.user.email ?? ''} editable={false} textContentType="username" autoComplete="username" />
      </View>
      <View style={styles.group}>
        <T variant="label">{tr("New password")}</T>
        <T variant="caption">{tr("At least")} {MIN_LENGTH} {tr("characters. You can still sign in with an emailed code.")}</T>
        <Field
          value={password}
          onChangeText={setPasswordText}
          placeholder={tr("New password")}
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
          autoComplete="new-password"
          passwordRules={`minlength: ${MIN_LENGTH};`}
          autoFocus
        />
        <Field
          value={confirm}
          onChangeText={setConfirm}
          placeholder={tr("Repeat it")}
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
          autoComplete="new-password"
          onSubmitEditing={() => !tooShort && confirm === password && save()}
          returnKeyType="done"
        />
        {mismatch ? <T variant="caption">{tr("The two passwords differ.")}</T> : null}
      </View>
      <Button title={tr("Set password")} icon="lock" loading={busy} disabled={tooShort || confirm !== password} onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.lg, gap: Spacing.xl },
  group: { gap: Spacing.sm },
});
