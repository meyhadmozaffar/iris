import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Persistence } from 'firebase/auth';

// Metro resolves firebase/auth to its React Native build, which has this export; the web typings don't list it.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getReactNativePersistence } = require('firebase/auth') as { getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence };

/** Phones: keep people signed in across launches with AsyncStorage. */
export const authPersistence: Persistence = getReactNativePersistence(AsyncStorage);
