import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, initializeAuth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

import { EMULATOR_HOST, FIREBASE_CONFIG, USE_EMULATORS } from '../config';
import { authPersistence } from './persistence';

// The emulators accept any project id that starts with "demo-", with no real project behind it.
const config = USE_EMULATORS ? { apiKey: 'demo-key', projectId: 'demo-iris', storageBucket: 'demo-iris.appspot.com', authDomain: 'localhost', appId: 'demo' } : FIREBASE_CONFIG;

export const app = getApps()[0] ?? initializeApp(config);
export const auth = initializeAuth(app, { persistence: authPersistence });
// Firestore refuses `undefined` fields; optional post fields are simply left out instead.
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
export const storage = getStorage(app);

if (USE_EMULATORS) {
  connectAuthEmulator(auth, `http://${EMULATOR_HOST}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, EMULATOR_HOST, 8080);
  connectStorageEmulator(storage, EMULATOR_HOST, 9199);
}
