import { connectStorageEmulator, deleteObject, getDownloadURL, getStorage, listAll, ref, uploadBytes, type StorageReference } from 'firebase/storage';

import type { UserPhoto } from '../data/types';
import { EMULATOR_HOST, USE_EMULATORS } from '../config';
import { app } from './index';

/**
 * Firebase Storage, for PHOTO_STORE = 'storage' (needs the Blaze plan and storage.rules deployed).
 * Loaded only in that mode, so the free setup never touches Storage.
 */
let connected = false;
const storage = () => {
  const s = getStorage(app);
  if (USE_EMULATORS && !connected) connectStorageEmulator(s, EMULATOR_HOST, 9199);
  connected = true;
  return s;
};

export async function uploadToStorage(small: { uri: string; width: number; height: number }, path: string): Promise<UserPhoto> {
  const blob = await (await fetch(small.uri)).blob();
  const target = ref(storage(), path);
  await uploadBytes(target, blob, { contentType: 'image/jpeg' });
  return { uri: await getDownloadURL(target), width: small.width, height: small.height };
}

/** Deletes everything under a folder in Storage, ignoring files that are already gone. */
export async function deleteStorageFolder(path: string): Promise<void> {
  const walk = async (folder: StorageReference): Promise<void> => {
    const list = await listAll(folder);
    await Promise.all([...list.items.map((i) => deleteObject(i).catch((error) => {
      if (error.code !== 'storage/object-not-found') throw error;
    })), ...list.prefixes.map(walk)]);
  };
  const root = ref(storage(), path);
  await walk(root);
  const remaining = await listAll(root);
  if (remaining.items.length || remaining.prefixes.length) throw new Error('Storage cleanup incomplete');
}
