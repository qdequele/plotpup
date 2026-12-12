/**
 * The first-run screen ("what have you seen?") is shown once per account, whatever the library already holds.
 * Done is remembered twice: on this phone (so it works offline, and before the profile has loaded) and on the
 * profile (so a second phone or a reinstall doesn't ask again).
 */
import 'expo-sqlite/localStorage/install';

import { useEffect, useSyncExternalStore } from 'react';

import { updateMyProfile } from './cloud';
import { queryClient } from './queries';
import { useMyProfile } from './social';
import { getSession, useSession } from './supabase';

const key = (userId: string | undefined) => `onboarded:${userId ?? 'local'}`;

let version = 0;
let deferred = false; // "later": let the app open until the next launch, without counting as done
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const changed = () => {
  version++;
  listeners.forEach((l) => l());
};

async function saveToProfile() {
  await updateMyProfile({ onboarded_at: new Date().toISOString() });
  await queryClient.invalidateQueries({ queryKey: ['cloud', 'me'] });
}

/** Whether the app may skip the first-run screen for the signed-in account. */
export function useOnboarded() {
  useSyncExternalStore(subscribe, () => version);
  const userId = useSession().session?.user.id;
  const profile = useMyProfile();
  const local = localStorage.getItem(key(userId)) !== null;
  const remote = !!profile.data?.onboarded_at;

  // Finished offline, or on a build older than the profile column: write it to the profile when possible.
  const missing = local && !!userId && profile.data != null && !remote;
  useEffect(() => {
    if (missing) saveToProfile().catch(() => {});
  }, [missing]);

  return local || remote || deferred;
}

export function completeOnboarding() {
  const userId = getSession()?.user.id;
  localStorage.setItem(key(userId), new Date().toISOString());
  changed();
  if (userId) saveToProfile().catch((e) => console.warn('Could not save onboarding to the profile', e));
}

/** Opens the app for now; the screen comes back at the next launch. For when the lists can't be loaded. */
export function deferOnboarding() {
  deferred = true;
  changed();
}
