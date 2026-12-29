import AsyncStorage from '@react-native-async-storage/async-storage';

const LOGGED_OUT = 'iris.loggedOut';
const SAVE_LATER = 'iris.saveAccountLater';

/** Someone who logged out on this device should see Log in next time, not a new profile. */
export const rememberLogOut = (out: boolean) => (out ? AsyncStorage.setItem(LOGGED_OUT, '1') : AsyncStorage.removeItem(LOGGED_OUT));
export const didLogOut = async () => (await AsyncStorage.getItem(LOGGED_OUT)) === '1';

/** "Later" on Home's reminder to add an email hides it for a week. It is kept per account. */
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const saveLater = (uid: string) => AsyncStorage.setItem(SAVE_LATER, JSON.stringify({ uid, at: Date.now() }));
export async function isSavingLater(uid: string) {
  const note = JSON.parse((await AsyncStorage.getItem(SAVE_LATER)) ?? 'null') as { uid: string; at: number } | null;
  return note?.uid === uid && Date.now() - note.at < WEEK_MS;
}
