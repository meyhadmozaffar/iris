import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { deleteObject, getDownloadURL, listAll, ref, uploadBytes, type StorageReference } from 'firebase/storage';

import type { UserPhoto } from '../data/types';
import { storage } from './index';

const MAX_EDGE = 1600;

/** True for a photo that only exists on this device (picked or taken, not uploaded yet). */
export const isLocalPhoto = (p: UserPhoto) => !/^https?:\/\//.test(p.uri);

/** Shrinks a photo to at most 1600px on its long edge, uploads it as JPEG, and returns the hosted copy. */
export async function uploadPhoto(photo: UserPhoto, path: string): Promise<UserPhoto> {
  const scale = Math.min(1, MAX_EDGE / Math.max(photo.width || MAX_EDGE, photo.height || MAX_EDGE));
  const resize = scale < 1 ? [{ resize: { width: Math.round(photo.width * scale) } }] : [];
  const small = await manipulateAsync(photo.uri, resize, { compress: 0.75, format: SaveFormat.JPEG });
  const blob = await (await fetch(small.uri)).blob();
  const target = ref(storage, path);
  await uploadBytes(target, blob, { contentType: 'image/jpeg' });
  return { uri: await getDownloadURL(target), width: small.width, height: small.height };
}

/** Deletes everything under a folder in Storage, ignoring files that are already gone. */
export async function deleteFolder(path: string): Promise<void> {
  const walk = async (folder: StorageReference): Promise<void> => {
    const list = await listAll(folder);
    await Promise.all([...list.items.map((i) => deleteObject(i).catch(() => {})), ...list.prefixes.map(walk)]);
  };
  await walk(ref(storage, path)).catch(() => {});
}
