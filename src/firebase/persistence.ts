import { browserLocalPersistence, type Persistence } from 'firebase/auth';

/** Web: keep people signed in across visits with the browser's storage. */
export const authPersistence: Persistence = browserLocalPersistence;
