import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, initializeAuth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore';
import { connectStorageEmulator, FirebaseStorage, getStorage } from 'firebase/storage';

import { EMULATOR_HOST, FIREBASE_CONFIG, PHOTO_UPLOADS, USE_EMULATORS } from '../config';
import { authPersistence } from './persistence';

// The emulators accept any project id that starts with "demo-", with no real project behind it.
const config = USE_EMULATORS ? { apiKey: 'demo-key', projectId: 'demo-iris', storageBucket: 'demo-iris.appspot.com', authDomain: 'localhost', appId: 'demo' } : FIREBASE_CONFIG;

export const app = getApps()[0] ?? initializeApp(config);
export const auth = initializeAuth(app, { persistence: authPersistence });
// Firestore refuses `undefined` fields; optional post fields are simply left out instead.
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
/** Only set up with photo uploads on (Storage needs the Blaze plan). */
export const storage = (PHOTO_UPLOADS ? getStorage(app) : null) as FirebaseStorage;

if (USE_EMULATORS) {
  connectAuthEmulator(auth, `http://${EMULATOR_HOST}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, EMULATOR_HOST, 8080);
  if (PHOTO_UPLOADS) connectStorageEmulator(storage, EMULATOR_HOST, 9199);
}
