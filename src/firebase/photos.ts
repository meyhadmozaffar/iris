import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { PHOTO_STORE } from '../config';
import type { UserPhoto } from '../data/types';
import { db } from './index';

/**
 * Photos are saved one of two ways (PHOTO_STORE in config.ts):
 * - 'firestore' (free Spark plan): shrunk to a small JPEG and kept as its own document in
 *   /photos. A post refers to it as "iris-photo:{id}", and it is only downloaded when shown.
 * - 'storage' (Blaze plan): uploaded to Firebase Storage and referred to by its https URL.
 */
export const PHOTO_SCHEME = 'iris-photo:';

/** True for a photo that only exists on this device (picked or taken, not saved yet). */
export const isLocalPhoto = (p: UserPhoto) => !/^https?:\/\//.test(p.uri) && !p.uri.startsWith(PHOTO_SCHEME);

const storedId = (uri: string) => (uri.startsWith(PHOTO_SCHEME) ? uri.slice(PHOTO_SCHEME.length) : undefined);

/** Firestore documents max out at 1 MiB; stay well under it. */
const MAX_DATA = 700_000;
/** Tried in order until the photo is small enough. */
const SIZES = [
  { edge: 1080, quality: 0.6 },
  { edge: 900, quality: 0.55 },
  { edge: 800, quality: 0.5 },
  { edge: 600, quality: 0.45 },
];

async function shrink(photo: UserPhoto, edge: number, quality: number, base64: boolean) {
  const scale = Math.min(1, edge / Math.max(photo.width || edge, photo.height || edge));
  const resize = scale < 1 ? [{ resize: { width: Math.round(photo.width * scale) } }] : [];
  return manipulateAsync(photo.uri, resize, { compress: quality, format: SaveFormat.JPEG, base64 });
}

/** A small JPEG copy as base64, for naming the artwork in it. */
export async function photoToName(photo: UserPhoto): Promise<string> {
  const small = await shrink(photo, 1080, 0.7, true);
  return (small.base64 ?? '').replace(/^data:[^,]*,/, '');
}

/**
 * Saves a photo from this device and returns the saved copy to store on a post or profile.
 * `path` says whose it is and what it belongs to, e.g. users/{uid}/posts/{postId}/1.jpg,
 * so deletePhotos can find everything under a post or a member.
 */
export async function uploadPhoto(photo: UserPhoto, path: string): Promise<UserPhoto> {
  const owner = path.split('/')[1];
  if (PHOTO_STORE === 'storage') {
    const { uploadToStorage } = await import('./storagePhotos');
    const small = await shrink(photo, 1600, 0.75, false);
    return uploadToStorage(small, path);
  }
  for (const { edge, quality } of SIZES) {
    const small = await shrink(photo, edge, quality, true);
    const data = (small.base64 ?? '').replace(/^data:[^,]*,/, '');
    if (!data || data.length > MAX_DATA) continue;
    const ref = doc(collection(db, 'photos'));
    await setDoc(ref, { owner, path, data, width: small.width, height: small.height, createdAt: new Date().toISOString() });
    cache.set(ref.id, `data:image/jpeg;base64,${data}`);
    return { uri: PHOTO_SCHEME + ref.id, width: small.width, height: small.height };
  }
  throw new Error('photo-too-large');
}

/** Deletes one saved photo (no-op for bundled or device photos). */
export async function deletePhoto(photo: UserPhoto | undefined | null): Promise<void> {
  const id = photo && storedId(photo.uri);
  if (id) await deleteDoc(doc(db, 'photos', id)).catch(() => {});
}

/** Deletes every saved photo whose path starts with `prefix` (e.g. everything of a member, or of one post). */
export async function deletePhotos(prefix: string): Promise<void> {
  if (PHOTO_STORE === 'storage') {
    const { deleteStorageFolder } = await import('./storagePhotos');
    return deleteStorageFolder(prefix);
  }
  const owner = prefix.split('/')[1];
  const snap = await getDocs(query(collection(db, 'photos'), where('owner', '==', owner))).catch(() => undefined);
  if (!snap) return;
  await Promise.all(snap.docs.filter((d) => String(d.data().path).startsWith(prefix)).map((d) => deleteDoc(d.ref).catch(() => {})));
}

// ---- Showing saved photos ----

const cache = new Map<string, string>();
const inflight = new Map<string, Promise<string | undefined>>();

function load(id: string) {
  let p = inflight.get(id);
  if (!p) {
    p = getDoc(doc(db, 'photos', id))
      .then((s) => {
        const data = s.exists() ? (s.data().data as string) : undefined;
        if (!data) return undefined;
        const uri = `data:image/jpeg;base64,${data}`;
        cache.set(id, uri);
        return uri;
      })
      .catch(() => undefined)
      .finally(() => inflight.delete(id));
    inflight.set(id, p);
  }
  return p;
}

/** What an <Image> should load for a photo: saved photos are fetched (once) from Firestore. */
export function usePhotoUri(uri: string | undefined): string | undefined {
  const id = uri && storedId(uri);
  const [loaded, setLoaded] = useState<{ id: string; uri: string }>();
  const cached = id ? cache.get(id) : undefined;
  useEffect(() => {
    if (!id || cached) return;
    let live = true;
    (cache.has(id) ? Promise.resolve(cache.get(id)) : load(id)).then((uri) => { if (live && uri) setLoaded({ id, uri }); });
    return () => {
      live = false;
    };
  }, [id, cached]);
  return id ? (loaded?.id === id ? loaded.uri : cached) : uri;
}
