import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser, onAuthStateChanged, onIdTokenChanged, signOut } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { createContext, ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { eraseData, loadState, saveRecord } from './storage';
import type { WallLayout } from './components/GalleryWall';
import { deleteMemberData } from './firebase/deleteAccount';
import { createVisit, editVisit } from './firebase/visits';
import { forgetNamingChoice } from './hooks/useNamingChoice';
import { usePostSources } from './hooks/usePostSources';
import type { PostScope } from './firebase/postQueries';
import { PHOTO_STORE, PHOTO_UPLOADS } from './config';
import { artworks, exhibitions, venues } from './data/seed';
import { Artwork, BannerImage, Comment, Exhibition, Post, PostPhoto, ReactionKey, REACTIONS, User, UserPhoto, Venue, Verdict } from './data/types';
import { cleanFavorites, type Favorite } from './favorites';
import { rememberLogOut } from './deviceNotes';
import { auth, db } from './firebase';
import { deletePhoto, deletePhotos, isLocalPhoto, uploadPhoto } from './firebase/photos';

const byId = <T extends { id: string }>(list: T[]) => Object.fromEntries(list.map((x) => [x.id, x])) as Record<string, T>;

/** Every member we've loaded, by id. Kept in sync with Firestore by the provider; read by helpers below. */
export const userById: Record<string, User> = {};
export const venueById = byId(venues);
export const artworkById = byId(artworks);
export const exhibitionById = byId(exhibitions);

// Which show a work belongs to (for stand-in works, whose picture is the show's). Rebuilt when shows are added.
let showOfArtwork = new Map<string, Exhibition>();
let showOfArtworkFrom = -1;
export function exhibitionForArtwork(artworkId: string): Exhibition | undefined {
  const shows = Object.values(exhibitionById);
  if (shows.length !== showOfArtworkFrom) {
    showOfArtwork = new Map(shows.flatMap((e) => e.artworkIds.map((a) => [a, e] as const)));
    showOfArtworkFrom = shows.length;
  }
  return showOfArtwork.get(artworkId);
}

export const engagement = (p: Post) => Object.values(p.reactions).reduce((a, b) => a + b, 0) + p.comments.length * 3;

export interface NewPost {
  exhibitionId: string;
  artworkId: string;
  status: 'seen' | 'want';
  verdict?: Verdict;
  caption: string;
  tags: string[];
  photos?: PostPhoto[];
  visitedAt?: string;
  withUserIds?: string[];
  showTitle?: string;
  venueName?: string;
  artworkTitle?: string;
  artistName?: string;
}

export interface NewExhibition {
  title: string;
  artist: string;
  /** An existing venue, or a new one described by name and city. */
  venueId?: string;
  venueName: string;
  city: string;
  opens?: string;
  closes?: string;
}

export interface ProfileInput {
  name: string;
  handle: string;
  bio: string;
  /** A newly picked photo (uploaded on save), the current one, or undefined for initials. */
  photo?: UserPhoto;
}

export interface Follow {
  follower: string;
  followee: string;
  createdAt: string;
}

/** A show someone added, with whatever new venue and stand-in artwork it needed. */
interface AddedShow {
  exhibition: Exhibition;
  artwork: Artwork;
  venue?: Venue;
}

export type AuthStatus = 'loading' | 'signedOut' | 'needsProfile' | 'signedIn';

/**
 * How a post is stored in Firestore: reactions keyed by member, so each person can only change their own.
 * Comments are separate documents under posts/{id}/comments, so each one can be deleted on its own.
 */
export type PostDoc = Omit<Post, 'id' | 'reactions' | 'myReaction' | 'reactedBy' | 'comments'> & { reactions: Record<string, { key: ReactionKey; at: string }> };

interface Store {
  /** False until we know whether someone is signed in and their data has arrived. */
  ready: boolean;
  status: AuthStatus;
  /** The signed-in member's id ('' when signed out). */
  me: string;
  users: User[];
  posts: Post[];
  friendPage: Set<string>;
  moreFriends: boolean;
  loadMoreFriends: () => void;
  watchPosts: ReturnType<typeof usePostSources>['watchPosts'];
  deletion: 'idle' | 'running' | 'retry';
  /** No email yet, so this profile can only be opened on this device. */
  guest: boolean;
  follows: Follow[];
  /** Who the signed-in member follows. */
  following: Set<string>;
  followerCount: (userId: string) => number;
  followingCount: (userId: string) => number;
  wantToSee: Set<string>;
  catalog: Exhibition[];
  /** The last thing that failed to save, for a toast. Cleared by clearSyncError. */
  syncError: string;
  clearSyncError: () => void;

  handleAvailable: (handle: string) => Promise<boolean>;
  saveProfile: (input: ProfileInput) => Promise<void>;
  /** Deletes the member's posts, comments, reactions, follows and profile, then the account. Returns to sign-in. */
  deleteAccount: () => Promise<void>;
  /** Leaves the account on this device. Nothing in it is deleted. */
  logOut: () => Promise<void>;
  /** Deletes a comment: your own, or anyone's on your post. */
  deleteComment: (postId: string, commentId: string) => void;
  /** Puts a just-deleted comment back (Undo). */
  restoreComment: (postId: string, comment: Comment) => void;

  addExhibition: (input: NewExhibition) => Promise<string>;
  setBanner: (photo: BannerImage | undefined) => void;
  /** Uses a catalog artwork as the banner (no upload needed). */
  setBannerArtwork: (artworkId: string | undefined) => void;
  setWallLayout: (layout: WallLayout | undefined) => void;
  /** Uploads any new photos, then saves. Rejects if that didn't work. */
  setFavorites: (favorites: Favorite[]) => Promise<void>;
  toggleReaction: (postId: string, key: ReactionKey) => void;
  addComment: (postId: string, text: string) => void;
  addPost: (input: NewPost) => Promise<string>;
  /** Updates the fields a person can edit on their own post. */
  updatePost: (postId: string, input: NewPost) => Promise<void>;
  /** Removes a post and returns what's needed to put it back (for Undo). */
  removePost: (postId: string) => { post: Post; index: number } | undefined;
  restorePost: (post: Post, index: number) => void;
  toggleFollow: (userId: string) => void;
  toggleWant: (exhibitionId: string) => void;
  setWant: (exhibitionId: string, on: boolean) => void;
  setFollow: (userId: string, on: boolean) => void;
}

const ReactionContext = createContext<Store['toggleReaction'] | null>(null);
export function useReactionAction() {
  const action = useContext(ReactionContext);
  if (!action) throw new Error('Missing StoreProvider');
  return action;
}

const StoreContext = createContext<Store | null>(null);

const DELETION_KEY = 'iris.deletionInProgress';
const UNDO_WINDOW_MS = 8000;

export const HANDLE_PATTERN = /^[a-z0-9._]{3,20}$/;
export const normalizeHandle = (h: string) => h.trim().replace(/^@/, '').toLowerCase();

const emptyCounts = (): Record<ReactionKey, number> => Object.fromEntries(REACTIONS.map((r) => [r.key, 0])) as Record<ReactionKey, number>;

function fromDoc(id: string, d: PostDoc, me: string, comments: Comment[]): Post {
  const reactions = emptyCounts();
  for (const r of Object.values(d.reactions ?? {})) if (r?.key in reactions) reactions[r.key] += 1;
  return { ...d, id, comments, tags: d.tags ?? [], reactions, myReaction: d.reactions?.[me]?.key, reactedBy: d.reactions ?? {} };
}

function toDoc(p: Post): PostDoc {
  const { id: _id, reactions: _r, myReaction: _m, reactedBy, comments: _c, ...rest } = p;
  return { ...rest, reactions: reactedBy ?? {} };
}

/** Puts a show someone added into the in-memory catalog that every screen reads from. */
function registerShow({ exhibition, artwork, venue }: AddedShow) {
  if (venue && !venueById[venue.id]) {
    venues.push(venue);
    venueById[venue.id] = venue;
  }
  if (!artworkById[artwork.id]) {
    artworks.push(artwork);
    artworkById[artwork.id] = artwork;
  }
  if (!exhibitionById[exhibition.id]) {
    exhibitions.push(exhibition);
    exhibitionById[exhibition.id] = exhibition;
  }
}

const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState<{ uid: string } | null>();
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [deletion, setDeletion] = useState<Store['deletion']>('idle');
  const writing = useRef(false);
  const [follows, setFollows] = useState<Follow[]>([]);
  const [comments, setComments] = useState<(Comment & { postId: string })[]>([]);
  const [catalog, setCatalog] = useState(() => [...exhibitions]);
  const [guest, setGuest] = useState(false);
  const [localReady, setLocalReady] = useState(false);
  const [syncError, setSyncError] = useState('');

  const me = authed?.uid ?? '';
  const following = useMemo(() => new Set(follows.filter((f) => f.follower === me).map((f) => f.followee)), [follows, me]);
  const { postDocs, watchPosts, friendPage, moreFriends, loadMoreFriends } = usePostSources(me, following, setSyncError);
  const fail = useCallback((what: string) => (e: unknown) => {
    console.warn(what, e);
    setSyncError(what);
  }, []);

  useEffect(() => {
    // Upgrade device-only data without publishing earlier private visits to Firebase.
    loadState().catch(() => setSyncError('Local storage unavailable. Drafts and searches cannot be saved.'))
      .finally(() => setLocalReady(true));
  }, []);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        if (u) {
          AsyncStorage.getItem(DELETION_KEY).then((pending) => {
            if (auth.currentUser?.uid !== u.uid) return;
            if (pending === u.uid) setDeletion('retry');
            setAuthed({ uid: u.uid });
          }).catch(() => {
            if (auth.currentUser?.uid !== u.uid) return;
            setSyncError('Local storage unavailable.');
            setAuthed({ uid: u.uid });
          });
        } else {
          setAuthed(null);
          setDeletion('idle');
          setUsers([]);
          setUsersLoaded(false);
          setFollows([]);
          setComments([]);
        }
      }),
    [],
  );

  // Also runs when an email is added to the account that is already open.
  useEffect(() => onIdTokenChanged(auth, (u) => setGuest(!!u?.isAnonymous)), []);

  // Everything below is readable only when signed in (see firestore.rules).
  useEffect(() => {
    if (!me) return;
    const unsubs = [
      onSnapshot(
        collection(db, 'users'),
        (snap) => {
          // createdAt defaults to '' so sorting never trips over a half-written profile.
          const list = snap.docs.map((d) => { const u = d.data() as Omit<User, 'id'>; return { ...u, createdAt: u.createdAt ?? '', id: d.id }; });
          for (const k of Object.keys(userById)) delete userById[k];
          for (const u of list) userById[u.id] = u;
          setUsers(list);
          setUsersLoaded(true);
        },
        fail('Couldn’t load people'),
      ),
      onSnapshot(collection(db, 'follows'), (snap) => setFollows(snap.docs.map((d) => d.data() as Follow)), fail('Couldn’t load follows')),
      onSnapshot(
        collectionGroup(db, 'comments'),
        (snap) => setComments(snap.docs.map((d) => ({ ...(d.data() as Omit<Comment, 'id'> & { postId: string }), id: d.id }))),
        fail('Couldn’t load comments'),
      ),
      onSnapshot(
        collection(db, 'shows'),
        (snap) => {
          snap.docs.forEach((d) => {
            const { exhibition, artwork, venue } = d.data() as { exhibition: Exhibition; artwork: Artwork; venue?: Venue };
            // Skip a record that's missing its show or artwork rather than breaking the whole list.
            if (exhibition?.id && artwork?.id) registerShow({ exhibition, artwork, venue: venue ?? undefined });
          });
          setCatalog([...exhibitions]);
        },
        fail('Couldn’t load added shows'),
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [me, fail]);

  const meUser = me ? users.find((u) => u.id === me) : undefined;
  const status: AuthStatus = authed === null ? 'signedOut' : !authed ? 'loading' : !usersLoaded ? 'loading' : meUser ? 'signedIn' : 'needsProfile';

  const commentsByPost = useMemo(() => {
    const by: Record<string, Comment[]> = {};
    for (const c of comments) (by[c.postId] ??= []).push({ id: c.id, userId: c.userId, text: c.text, createdAt: c.createdAt });
    for (const list of Object.values(by)) list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return by;
  }, [comments]);

  const posts = useMemo(() => {
    // Posts and their shared catalog entries arrive in independent snapshots.
    const known = new Set(catalog.map((e) => e.id));
    return postDocs
      .filter(({ d }) => known.has(d.exhibitionId) && artworkById[d.artworkId] && venueById[exhibitionById[d.exhibitionId].venueId])
      .map(({ id, d }) => fromDoc(id, d, me, commentsByPost[id] ?? []))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [postDocs, me, commentsByPost, catalog]);

  const postsRef = useRef(posts);
  const docsRef = useRef(postDocs);
  const commentsRef = useRef(comments);
  useLayoutEffect(() => {
    postsRef.current = posts;
    docsRef.current = postDocs;
    commentsRef.current = comments;
  }, [posts, postDocs, comments]);

  const followerCount = useCallback((uid: string) => follows.filter((f) => f.followee === uid).length, [follows]);
  const followingCount = useCallback((uid: string) => follows.filter((f) => f.follower === uid).length, [follows]);
  const wantToSee = useMemo(() => new Set(meUser?.want ?? []), [meUser]);

  // ---- Account ----

  const handleAvailable = useCallback(
    async (handle: string) => {
      const h = normalizeHandle(handle);
      if (!HANDLE_PATTERN.test(h)) return false;
      const snap = await getDoc(doc(db, 'handles', h));
      return !snap.exists() || snap.data().uid === me;
    },
    [me],
  );

  const saveProfile = useCallback(
    async (input: ProfileInput) => {
      if (!me) throw new Error('Not signed in');
      const handle = normalizeHandle(input.handle);
      const photo = input.photo && isLocalPhoto(input.photo) ? (PHOTO_UPLOADS ? await uploadPhoto(input.photo, `users/${me}/avatar-${Date.now()}.jpg`) : undefined) : input.photo;
      const oldPhoto = userById[me]?.photo;
      // Claim the handle and write the profile together, so two people can't end up with the same one.
      await runTransaction(db, async (tx) => {
        const handleRef = doc(db, 'handles', handle);
        const taken = await tx.get(handleRef);
        if (taken.exists() && taken.data().uid !== me) throw new Error('handle-taken');
        const userRef = doc(db, 'users', me);
        const current = await tx.get(userRef);
        const old = current.exists() ? (current.data() as User).handle : undefined;
        if (old && old !== handle) tx.delete(doc(db, 'handles', old));
        if (!taken.exists()) tx.set(handleRef, { uid: me });
        const fields = { name: input.name.trim(), handle, bio: input.bio.trim(), photo: photo ?? deleteField() };
        if (current.exists()) tx.update(userRef, fields);
        else tx.set(userRef, { ...fields, photo: photo ?? null, want: [], createdAt: new Date().toISOString() });
      });
      if (oldPhoto && oldPhoto.uri !== photo?.uri) deletePhoto(oldPhoto);
    },
    [me],
  );

  const deleteAccount = useCallback(async () => {
    const user = auth.currentUser;
    if (!user || user.uid !== me || writing.current) throw new Error('Wait for pending saves');
    writing.current = true;
    setDeletion('running');
    try {
      // The profile can disappear before Auth succeeds. Keep retry available across restarts.
      await AsyncStorage.setItem(DELETION_KEY, me);
      await deleteMemberData(db, me);
      if (PHOTO_STORE === 'storage') await deletePhotos(`users/${me}/`);
      await eraseData();
      forgetNamingChoice();
      await deleteUser(user);
      await AsyncStorage.removeItem(DELETION_KEY).catch(() => {});
    } catch (error) {
      setDeletion('retry');
      throw error;
    } finally {
      writing.current = false;
    }
  }, [me]);

  const logOut = useCallback(async () => {
    if (writing.current) throw new Error('Wait for pending saves');
    // Drafts, recent searches and the permission to send photos belong to whoever is leaving, not to the next person here.
    // Records from the device-only beta stay: they exist nowhere else.
    await Promise.all([saveRecord('logDraft', null), saveRecord('recentSearches', null), saveRecord('photoNaming', null)]).catch(() => {});
    forgetNamingChoice();
    await rememberLogOut(true).catch(() => {});
    await signOut(auth);
  }, []);

  // ---- Profile bits ----

  const setBanner = useCallback(
    (photo: BannerImage | undefined) => {
      if (!me) return;
      (async () => {
        const old = userById[me]?.banner;
        const banner = photo && isLocalPhoto(photo) ? (PHOTO_UPLOADS ? { ...(await uploadPhoto(photo, `users/${me}/banner-${Date.now()}.jpg`)), ...(photo.frame && { frame: photo.frame }) } : undefined) : photo;
        await updateDoc(doc(db, 'users', me), { banner: banner ?? deleteField() });
        // Keep the replaced banner while Undo can still bring it back.
        if (old && old.uri !== banner?.uri) setTimeout(() => userById[me]?.banner?.uri !== old.uri && deletePhoto(old), UNDO_WINDOW_MS);
      })().catch(fail('Couldn’t save your banner'));
    },
    [me, fail],
  );

  const setBannerArtwork = useCallback(
    (artworkId: string | undefined) => {
      if (!me) return;
      updateDoc(doc(db, 'users', me), { bannerArtworkId: artworkId ?? deleteField() }).catch(fail('Couldn’t save your banner'));
    },
    [me, fail],
  );

  const setWallLayout = useCallback(
    (layout: WallLayout | undefined) => {
      if (!me) return;
      updateDoc(doc(db, 'users', me), { wallLayout: layout ?? deleteField() }).catch(fail('Couldn’t save your wall'));
    },
    [me, fail],
  );

  const setFavorites = useCallback(
    async (favorites: Favorite[]) => {
      if (!me) return;
      const before = cleanFavorites(userById[me]?.favorites);
      const saved: Favorite[] = [];
      for (const { photo, ...f } of favorites) {
        const kept = photo && isLocalPhoto(photo) ? await uploadPhoto(photo, `users/${me}/favorites/${Date.now()}.jpg`) : photo;
        // The database refuses fields that are set to undefined.
        const fields = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined)) as Omit<Favorite, 'photo'>;
        saved.push(kept ? { ...fields, photo: kept } : fields);
      }
      await updateDoc(doc(db, 'users', me), { favorites: saved });
      // Keep replaced photos while Undo can still bring them back.
      setTimeout(() => {
        const inUse = new Set(cleanFavorites(userById[me]?.favorites).map((f) => f.photo?.uri));
        for (const f of before) if (f.photo && !inUse.has(f.photo.uri)) deletePhoto(f.photo);
      }, UNDO_WINDOW_MS);
    },
    [me],
  );

  const setWant = useCallback(
    (exhibitionId: string, on: boolean) => {
      if (!me) return;
      updateDoc(doc(db, 'users', me), { want: on ? arrayUnion(exhibitionId) : arrayRemove(exhibitionId) }).catch(fail('Couldn’t update Want to see'));
    },
    [me, fail],
  );

  const toggleWant = useCallback((exhibitionId: string) => setWant(exhibitionId, !wantToSee.has(exhibitionId)), [setWant, wantToSee]);

  const setFollow = useCallback(
    (userId: string, on: boolean) => {
      if (!me || userId === me) return;
      const ref = doc(db, 'follows', `${me}_${userId}`);
      (on ? setDoc(ref, { follower: me, followee: userId, createdAt: new Date().toISOString() }) : deleteDoc(ref)).catch(fail(on ? 'Couldn’t follow' : 'Couldn’t unfollow'));
    },
    [me, fail],
  );

  const toggleFollow = useCallback((userId: string) => setFollow(userId, !following.has(userId)), [setFollow, following]);

  // ---- Shows ----

  const addExhibition = useCallback(
    async (input: NewExhibition) => {
      const stamp = newId('user');
      let venue: Venue | undefined;
      let venueId = input.venueId;
      if (!venueId) {
        venueId = `v_${stamp}`;
        venue = { id: venueId, name: input.venueName.trim(), city: input.city.trim() || 'Unknown city', kind: 'gallery' };
      }
      const artwork: Artwork = {
        id: `a_${stamp}`,
        title: input.title.trim(),
        artist: input.artist.trim() || 'Unknown artist',
        year: String(new Date().getFullYear()),
        aspect: 1,
        palette: ['#4B2A8C', '#B9A6F0', '#F4C430', '#1E1036'],
      };
      const exhibition: Exhibition = {
        id: `e_${stamp}`,
        title: input.title.trim(),
        venueId,
        artworkIds: [artwork.id],
        tags: [],
        opens: input.opens,
        closes: input.closes,
        blurb: 'Added by an Iris member. Details are pending review.',
        userAdded: true,
      };
      await setDoc(doc(db, 'shows', exhibition.id), { exhibition, artwork, venue: venue ?? null, addedBy: me, createdAt: new Date().toISOString() });
      registerShow({ exhibition, artwork, venue });
      setCatalog([...exhibitions]);
      return exhibition.id;
    },
    [me],
  );

  // ---- Posts ----

  const toggleReaction = useCallback(
    (postId: string, key: ReactionKey) => {
      if (!me) return;
      if (!docsRef.current.some(({ id }) => id === postId)) {
        setSyncError('Photos are still saving. Try again in a moment.');
        return;
      }
      const current = postsRef.current.find((p) => p.id === postId)?.myReaction;
      updateDoc(doc(db, 'posts', postId), { [`reactions.${me}`]: current === key ? deleteField() : { key, at: new Date().toISOString() } }).catch(fail('Couldn’t save your reaction'));
    },
    [me, fail],
  );

  const addComment = useCallback(
    (postId: string, text: string) => {
      if (!me) return;
      setDoc(doc(db, 'posts', postId, 'comments', newId('c')), { postId, userId: me, text: text.slice(0, 500), createdAt: new Date().toISOString() }).catch(fail('Couldn’t post your comment'));
    },
    [me, fail],
  );

  const deleteComment = useCallback(
    (postId: string, commentId: string) => {
      deleteDoc(doc(db, 'posts', postId, 'comments', commentId)).catch(fail('Couldn’t delete the comment'));
    },
    [fail],
  );

  const restoreComment = useCallback(
    (postId: string, c: Comment) => {
      setDoc(doc(db, 'posts', postId, 'comments', c.id), { postId, userId: c.userId, text: c.text, createdAt: c.createdAt }).catch(fail('Couldn’t restore the comment'));
    },
    [fail],
  );

  const saveVisit = useCallback(async (input: NewPost, editingId?: string) => {
    if (!me || writing.current) throw new Error('Save in progress');
    writing.current = true;
    const id = editingId ?? newId('p');
    const before = postsRef.current.find((p) => p.id === id)?.photos ?? [];
    const uploaded: UserPhoto[] = [];
    try {
      const photos: PostPhoto[] = [];
      for (const entry of input.photos ?? []) {
        if (!isLocalPhoto(entry.photo)) {
          photos.push(entry);
          continue;
        }
        if (!PHOTO_UPLOADS) throw new Error('Photo uploads disabled');
        const photo = await uploadPhoto(entry.photo, `users/${me}/posts/${id}/${newId('photo')}.jpg`);
        uploaded.push(photo);
        photos.push({ ...entry, photo });
      }
      const visit = { ...input, photos: photos.length ? photos : undefined };
      if (editingId) await editVisit(db, id, visit);
      else await createVisit(db, me, id, visit);
      // Old files must survive a rejected edit and the Undo window.
      if (before.some((old) => !photos.some((p) => p.photo.uri === old.photo.uri))) {
        setTimeout(async () => {
          const current = await getDoc(doc(db, 'posts', id)).catch(() => undefined);
          if (!current?.exists() || current.metadata.fromCache) return;
          const kept = (current.data() as PostDoc).photos ?? [];
          for (const old of before) if (!kept.some((p) => p.photo.uri === old.photo.uri)) void deletePhoto(old.photo);
        }, UNDO_WINDOW_MS);
      }
      return id;
    } catch (error) {
      await Promise.all(uploaded.map(deletePhoto));
      throw error;
    } finally {
      writing.current = false;
    }
  }, [me]);

  const addPost = useCallback((input: NewPost) => saveVisit(input), [saveVisit]);
  const updatePost = useCallback(async (id: string, input: NewPost) => {
    await saveVisit(input, id);
  }, [saveVisit]);

  const removePost = useCallback(
    (postId: string) => {
      const index = postsRef.current.findIndex((p) => p.id === postId);
      if (index < 0) return undefined;
      const post = postsRef.current[index];
      deleteDoc(doc(db, 'posts', postId)).catch(fail('Couldn’t delete the post'));
      // Remove its photos once Undo is no longer possible, unless it was restored.
      setTimeout(async () => {
        const back = await getDoc(doc(db, 'posts', postId)).catch(() => undefined);
        if (!back || back.exists()) return;
        deletePhotos(`users/${me}/posts/${postId}/`).catch(fail('Couldn’t remove visit photos'));
        const batch = writeBatch(db);
        for (const c of commentsRef.current) if (c.postId === postId) batch.delete(doc(db, 'posts', postId, 'comments', c.id));
        batch.commit().catch(() => {});
      }, UNDO_WINDOW_MS);
      return { post, index };
    },
    [me, fail],
  );

  const restorePost = useCallback(
    (post: Post) => {
      setDoc(doc(db, 'posts', post.id), toDoc(post)).catch(fail('Couldn’t restore the post'));
    },
    [fail],
  );

  const value = useMemo<Store>(
    () => ({
      ready: status !== 'loading',
      status,
      guest,
      me,
      users,
      posts,
      watchPosts, friendPage, moreFriends, loadMoreFriends, deletion,
      follows,
      following,
      followerCount,
      followingCount,
      wantToSee,
      catalog,
      syncError,
      clearSyncError: () => setSyncError(''),
      handleAvailable,
      saveProfile,
      deleteAccount,
      logOut,
      deleteComment,
      restoreComment,
      addExhibition,
      setBanner,
      setBannerArtwork,
      setWallLayout,
      setFavorites,
      toggleReaction,
      addComment,
      addPost,
      updatePost,
      removePost,
      restorePost,
      toggleFollow,
      toggleWant,
      setWant,
      setFollow,
    }),
    [status, guest, me, users, posts, watchPosts, friendPage, moreFriends, loadMoreFriends, deletion, follows, following, followerCount, followingCount, wantToSee, catalog, syncError, handleAvailable, saveProfile, deleteAccount, logOut, deleteComment, restoreComment, addExhibition, setBanner, setBannerArtwork, setWallLayout, setFavorites, toggleReaction, addComment, addPost, updatePost, removePost, restorePost, toggleFollow, toggleWant, setWant, setFollow],
  );

  return (
    <StoreContext.Provider value={value}>
      <ReactionContext.Provider key={me} value={toggleReaction}>{localReady && children}</ReactionContext.Provider>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}

/** Keep detail screens independent of the friends feed and release listeners on unmount. */
export function usePostScope(scope: PostScope, id: string) {
  const { me, watchPosts } = useStore();
  const [loaded, setLoaded] = useState('');
  const key = `${me}/${scope}/${id}`;
  useEffect(() => {
    if (scope === 'member' && id === me) return;
    return watchPosts(scope, id, () => setLoaded(key));
  }, [scope, id, me, key, watchPosts]);
  return loaded === key || (scope === 'member' && id === me);
}

export function useMe() {
  const { me } = useStore();
  return userById[me];
}

/** A member by id, or a placeholder for someone who has deleted their account. */
export function userOf(id: string): User {
  return userById[id] ?? { id, name: 'Former member', handle: 'former.member', bio: '', createdAt: '' };
}

/** A stable color per member for their initials. */
export function avatarColorFor(id: string) {
  const palette = ['#6342B5', '#C2185B', '#2E7D6B', '#E08E0B', '#3A5BA0', '#8E44AD', '#5D4037', '#00838F'];
  return palette[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % palette.length];
}

export function timeAgo(iso: string) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  return `${Math.round(days / 7)}w`;
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export function exhibitionDates(e: Exhibition) {
  if (!e.closes) return e.userAdded || e.datesPending ? 'Dates not listed yet' : 'Permanent collection';
  return e.opens ? `${shortDate(e.opens)} – ${shortDate(e.closes)}` : `Through ${shortDate(e.closes)}`;
}

/** Calendar days until the show closes (0 = last day, negative = closed), or undefined without a closing date. */
export function daysLeft(e: Exhibition) {
  if (!e.closes) return undefined;
  return Math.round((startOfDay(new Date(e.closes)).getTime() - startOfDay(new Date()).getTime()) / 86400_000);
}

/** The show's run has ended. */
export const isClosed = (e: Exhibition) => (daysLeft(e) ?? 0) < 0;

/** Closed within the last week: still offered on Log a visit for people who went at the end of the run. */
export const JUST_CLOSED_DAYS = 7;
export const isJustClosed = (e: Exhibition) => {
  const d = daysLeft(e);
  return d !== undefined && d < 0 && d >= -JUST_CLOSED_DAYS;
};

export const CLOSING_SOON_DAYS = 21;

export function isClosingSoon(e: Exhibition) {
  const d = daysLeft(e);
  return d !== undefined && d >= 0 && d <= CLOSING_SOON_DAYS;
}

/** Great-circle distance in kilometers. */
export function distanceKm(a: { lat?: number; lng?: number }, b: { lat?: number; lng?: number }) {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return Infinity;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

/** Whether the show is open on at least one day between `from` and `to` (inclusive). */
export function isOnViewDuring(e: Exhibition, from: Date, to: Date) {
  if (!e.closes) return true;
  const opens = e.opens ? startOfDay(new Date(e.opens)).getTime() : -Infinity;
  return opens <= startOfDay(to).getTime() && startOfDay(new Date(e.closes)).getTime() >= startOfDay(from).getTime();
}

/** The name an artist usually goes by: "Vincent van Gogh" → "Van Gogh", "Willem de Kooning" → "de Kooning", "Wassily Kandinsky" → "Kandinsky". */
export function shortArtist(name: string) {
  const parts = name.split(' ');
  const particle = parts.findIndex((p, i) => i > 0 && i < parts.length - 1 && /^(van|de|da|di|von|del|la)$/i.test(p));
  const short = particle > 0 ? parts.slice(particle).join(' ') : parts[parts.length - 1];
  // English usage capitalizes "Van Gogh" but keeps "de Kooning" lowercase.
  return /^van /.test(short) ? 'V' + short.slice(1) : short;
}

/** The other members tagged in a visit. */
export function companionsOf(post: Post): User[] {
  return (post.withUserIds ?? []).filter((id) => id !== post.userId).map((id) => userById[id]).filter(Boolean);
}

/** "Visited Oct 25" when the visit was on a different day than the post, else ''. */
export function visitedLabel(post: Post) {
  if (!post.visitedAt || sameDay(new Date(post.visitedAt), new Date(post.createdAt))) return '';
  return `Visited ${new Date(post.visitedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

/** The work a post shows: the user's own artwork / artist names if they wrote them in, else the catalog's. */
export function postWork(post: Post) {
  const cover = post.photos?.[0];
  if (cover) return { title: cover.artworkTitle || 'Untitled', artist: cover.artistName || 'Unknown artist', year: '' };
  const a = artworkById[post.artworkId];
  return { title: post.artworkTitle || a.title, artist: post.artistName || a.artist, year: post.artworkTitle || post.artistName ? '' : a.year };
}

/** The photo a post leads with, if the user added any. */
export const coverPhoto = (post: Post) => post.photos?.[0]?.photo;

/** The show name a post displays: what the user wrote, else the listed exhibition title. */
export const postShowTitle = (post: Post) => post.showTitle || exhibitionById[post.exhibitionId].title;

/** The museum or gallery a post names: what the user wrote, else the listed venue. */
export const postVenueName = (post: Post) => post.venueName || venueById[exhibitionById[post.exhibitionId].venueId].name;
