import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Shown in Settings. Comes from app.json so there is one place to bump it. */
export const APP_VERSION = Constants.expoConfig?.version ?? '0.1.0';

/** Opens the GitHub feedback form. Leave empty to rely on TestFlight's own feedback. */
export const FEEDBACK_URL = 'https://github.com/meyhadmozaffar/iris/issues/new?template=beta-feedback.yml';

/** The public web beta. Sign-in links point here, and invites share it. */
export const PUBLIC_WEB_URL = 'https://meyhadmozaffar.github.io/iris';

/** Where this copy of the app is running on the web (localhost while testing), else the public beta. */
export function webAppUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const base = (Constants.expoConfig?.experiments as { baseUrl?: string } | undefined)?.baseUrl ?? '';
    return window.location.origin + base;
  }
  return PUBLIC_WEB_URL;
}

/** Whether people can add photos to visits, their profile and banner. */
export const PHOTO_UPLOADS = true;

/**
 * Where photos are saved. 'firestore' works on the free Spark plan: each photo is shrunk
 * (about 1080px) and kept as its own document. 'storage' uses Firebase Storage for full-size
 * photos, which needs the Blaze plan and storage.rules deployed.
 */
export const PHOTO_STORE: 'firestore' | 'storage' = 'firestore';

/**
 * Firebase project settings, from Firebase console → Project settings → Your apps → Web app.
 * These identify the project and are safe to publish; the security rules in firestore.rules
 * and storage.rules are what protect the data.
 */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDgbk46tzHsZfZAMXyleXx9nOsSFDn6NCk',
  authDomain: 'iris-251ca.firebaseapp.com',
  projectId: 'iris-251ca',
  storageBucket: 'iris-251ca.firebasestorage.app',
  messagingSenderId: '866462346148',
  appId: '1:866462346148:web:02275f04d770947de9ef31',
};

/**
 * Run against the local Firebase emulators (`npm run emulators`) instead of a real project.
 * On by default until FIREBASE_CONFIG is filled in; set EXPO_PUBLIC_FIREBASE_EMULATORS=0 or 1 to force it.
 */
export const USE_EMULATORS = process.env.EXPO_PUBLIC_FIREBASE_EMULATORS ? process.env.EXPO_PUBLIC_FIREBASE_EMULATORS === '1' : !FIREBASE_CONFIG.projectId;
export const EMULATOR_HOST = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST || 'localhost';

/**
 * Whether Iris offers to name the artwork in a photo. Turn on only after the nameArtwork function
 * is deployed (docs/prs/name-the-artwork). Always on with the emulators, for testing.
 */
export const NAME_ARTWORKS = USE_EMULATORS || false;
