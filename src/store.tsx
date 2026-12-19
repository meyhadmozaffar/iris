import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import type { WallLayout } from './components/GalleryWall';
import { artworks, exhibitions, ME, seedPosts, users, venues } from './data/seed';
import { Artwork, Exhibition, Post, PostPhoto, ReactionKey, UserPhoto, Venue, Verdict } from './data/types';

const byId = <T extends { id: string }>(list: T[]) => Object.fromEntries(list.map((x) => [x.id, x])) as Record<string, T>;

export const userById = byId(users);
export const venueById = byId(venues);
export const artworkById = byId(artworks);
export const exhibitionById = byId(exhibitions);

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
  /** Where to pin a new venue until it's reviewed (the user's location). */
  near: { lat: number; lng: number };
}

/** A show someone added, with whatever new venue and stand-in artwork it needed. */
interface AddedShow {
  exhibition: Exhibition;
  artwork: Artwork;
  venue?: Venue;
}

interface Store {
  /** False until saved data has been read from the device. */
  ready: boolean;
  posts: Post[];
  following: Set<string>;
  wantToSee: Set<string>;
  /** Bumps when a user adds a show, so lists built from the catalog refresh. */
  catalogVersion: number;
  addExhibition: (input: NewExhibition) => string;
  /** Banners people uploaded, by user id. */
  banners: Record<string, UserPhoto>;
  setBanner: (userId: string, photo: UserPhoto | undefined) => void;
  /** How each person arranged their gallery wall. */
  wallLayouts: Record<string, WallLayout>;
  setWallLayout: (userId: string, layout: WallLayout | undefined) => void;
  toggleReaction: (postId: string, key: ReactionKey) => void;
  addComment: (postId: string, text: string) => void;
  addPost: (input: NewPost) => string;
  /** Updates the fields a person can edit on their own post. */
  updatePost: (postId: string, input: NewPost) => void;
  /** Removes a post and returns what's needed to put it back (for Undo). */
  removePost: (postId: string) => { post: Post; index: number } | undefined;
  restorePost: (post: Post, index: number) => void;
  toggleFollow: (userId: string) => void;
  toggleWant: (exhibitionId: string) => void;
  setWant: (exhibitionId: string, on: boolean) => void;
  setFollow: (userId: string, on: boolean) => void;
  /** Wipes everything saved on this device and goes back to the demo data. */
  resetAll: () => void;
}

const StoreContext = createContext<Store | null>(null);

const STORAGE_KEY = 'iris.state.v1';
const SAVE_DELAY_MS = 500;

const DEFAULT_FOLLOWING = ['u_maya', 'u_jonah', 'u_priya', 'u_leo', 'u_ines', 'u_theo', 'u_lumen'];
const DEFAULT_WANT = ['e_picabia', 'e_fields'];

/** Puts a user-added show into the in-memory catalog that every screen reads from. */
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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [posts, setPosts] = useState<Post[]>(seedPosts);
  const [following, setFollowing] = useState(() => new Set(DEFAULT_FOLLOWING));
  const [wantToSee, setWantToSee] = useState(() => new Set(DEFAULT_WANT));
  const [catalogVersion, setCatalogVersion] = useState(0);
  const [added, setAdded] = useState<AddedShow[]>([]);
  const [banners, setBanners] = useState<Record<string, UserPhoto>>({});
  const [wallLayouts, setWallLayouts] = useState<Record<string, WallLayout>>({});

  // Load what this device saved last time.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw);
        (saved.added ?? []).forEach(registerShow);
        setAdded(saved.added ?? []);
        if (saved.posts) setPosts(saved.posts);
        if (saved.following) setFollowing(new Set(saved.following));
        if (saved.wantToSee) setWantToSee(new Set(saved.wantToSee));
        if (saved.banners) setBanners(saved.banners);
        if (saved.wallLayouts) setWallLayouts(saved.wallLayouts);
        setCatalogVersion((v) => v + 1);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // Save changes, a moment after the last one.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const state = { posts, following: [...following], wantToSee: [...wantToSee], banners, wallLayouts, added };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }, SAVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [ready, posts, following, wantToSee, banners, wallLayouts, added]);

  const resetAll = useCallback(() => {
    AsyncStorage.multiRemove([STORAGE_KEY, 'iris.logDraft.v1', 'iris.recentSearches.v1']).catch(() => {});
    setPosts(seedPosts);
    setFollowing(new Set(DEFAULT_FOLLOWING));
    setWantToSee(new Set(DEFAULT_WANT));
    setBanners({});
    setWallLayouts({});
    setAdded([]);
  }, []);

  const addExhibition = useCallback((input: NewExhibition) => {
    const stamp = Date.now();
    let venue: Venue | undefined;
    let venueId = input.venueId;
    if (!venueId) {
      venueId = `v_user_${stamp}`;
      venue = { id: venueId, name: input.venueName.trim(), city: input.city.trim() || 'Unknown city', kind: 'gallery', lat: input.near.lat, lng: input.near.lng };
    }
    const artwork: Artwork = {
      id: `a_user_${stamp}`,
      title: input.title.trim(),
      artist: input.artist.trim() || 'Unknown artist',
      year: String(new Date().getFullYear()),
      aspect: 1,
      palette: ['#4B2A8C', '#B9A6F0', '#F4C430', '#1E1036'],
    };
    const exhibition: Exhibition = {
      id: `e_user_${stamp}`,
      title: input.title.trim(),
      venueId,
      artworkIds: [artwork.id],
      tags: [],
      opens: input.opens,
      closes: input.closes,
      blurb: 'Added by an Iris member. Details are pending review.',
      userAdded: true,
    };
    const show = { exhibition, artwork, venue };
    registerShow(show);
    setAdded((prev) => [...prev, show]);
    setCatalogVersion((v) => v + 1);
    return exhibition.id;
  }, []);

  const setBanner = useCallback((userId: string, photo: UserPhoto | undefined) => {
    setBanners((prev) => {
      const next = { ...prev };
      photo ? (next[userId] = photo) : delete next[userId];
      return next;
    });
  }, []);

  const setWallLayout = useCallback((userId: string, layout: WallLayout | undefined) => {
    setWallLayouts((prev) => {
      const next = { ...prev };
      layout ? (next[userId] = layout) : delete next[userId];
      return next;
    });
  }, []);

  const toggleReaction = useCallback((postId: string, key: ReactionKey) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const reactions = { ...p.reactions };
        if (p.myReaction) reactions[p.myReaction] -= 1;
        const myReaction = p.myReaction === key ? undefined : key;
        if (myReaction) reactions[myReaction] += 1;
        return { ...p, reactions, myReaction };
      }),
    );
  }, []);

  const addComment = useCallback((postId: string, text: string) => {
    const comment = { id: `c_${Date.now()}`, userId: ME, text, createdAt: new Date().toISOString() };
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, comment] } : p)));
  }, []);

  const addPost = useCallback((input: NewPost) => {
    const id = `p_${Date.now()}`;
    const post: Post = {
      id,
      userId: ME,
      ...input,
      reactions: { heart: 0, love: 0, mind: 0, sad: 0, laugh: 0, gross: 0 },
      comments: [],
      createdAt: new Date().toISOString(),
    };
    setPosts((prev) => [post, ...prev]);
    if (input.status === 'want') setWantToSee((prev) => new Set(prev).add(input.exhibitionId));
    return id;
  }, []);

  const updatePost = useCallback((postId: string, input: NewPost) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, ...input } : p)));
  }, []);

  // Read through a ref so removePost can return the removed post synchronously.
  const postsRef = useRef(posts);
  postsRef.current = posts;

  const removePost = useCallback((postId: string) => {
    const index = postsRef.current.findIndex((p) => p.id === postId);
    if (index < 0) return undefined;
    const post = postsRef.current[index];
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    return { post, index };
  }, []);

  const restorePost = useCallback((post: Post, index: number) => {
    setPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [...prev.slice(0, index), post, ...prev.slice(index)]));
  }, []);

  const setWant = useCallback((exhibitionId: string, on: boolean) => {
    setWantToSee((prev) => {
      const next = new Set(prev);
      on ? next.add(exhibitionId) : next.delete(exhibitionId);
      return next;
    });
  }, []);

  const setFollow = useCallback((userId: string, on: boolean) => {
    setFollowing((prev) => {
      const next = new Set(prev);
      on ? next.add(userId) : next.delete(userId);
      return next;
    });
  }, []);

  const toggleFollow = useCallback((userId: string) => {
    setFollowing((prev) => {
      const next = new Set(prev);
      next.has(userId) ? next.delete(userId) : next.add(userId);
      return next;
    });
  }, []);

  const toggleWant = useCallback((exhibitionId: string) => {
    setWantToSee((prev) => {
      const next = new Set(prev);
      next.has(exhibitionId) ? next.delete(exhibitionId) : next.add(exhibitionId);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      ready,
      posts,
      following,
      wantToSee,
      catalogVersion,
      addExhibition,
      banners,
      setBanner,
      wallLayouts,
      setWallLayout,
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
      resetAll,
    }),
    [ready, posts, following, wantToSee, catalogVersion, addExhibition, banners, setBanner, wallLayouts, setWallLayout, toggleReaction, addComment, addPost, updatePost, removePost, restorePost, toggleFollow, toggleWant, setWant, setFollow, resetAll],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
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
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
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

/** "with Maya" / "with Maya and Jonah" / "with Maya, Jonah, and 2 others". */
export function withNames(ids: string[] | undefined) {
  if (!ids?.length) return '';
  const names = ids.map((id) => userById[id]?.name.split(' ')[0]).filter(Boolean);
  if (names.length === 1) return `with ${names[0]}`;
  if (names.length === 2) return `with ${names[0]} and ${names[1]}`;
  return `with ${names[0]}, ${names[1]}, and ${names.length - 2} ${names.length - 2 === 1 ? 'other' : 'others'}`;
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
