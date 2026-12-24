export type BasicReactionKey = 'heart' | 'love' | 'mind' | 'sad' | 'laugh' | 'gross';
/** A regular emoji, or one of Iris's art emoji as `art:<id>` (see data/emoji.ts). */
export type ReactionKey = BasicReactionKey | `art:${string}`;

export const REACTIONS: { key: BasicReactionKey; emoji: string }[] = [
  { key: 'heart', emoji: '❤️' },
  { key: 'love', emoji: '😍' },
  { key: 'mind', emoji: '🤯' },
  { key: 'sad', emoji: '😢' },
  { key: 'laugh', emoji: '😂' },
  { key: 'gross', emoji: '🤮' },
];

/** A visit is either loved (the heart) or not; there's no scale. */
export type Verdict = 'loved';

export const VERDICTS: { key: Verdict; label: string; emoji: string }[] = [{ key: 'loved', label: 'Loved it', emoji: '💜' }];

/** A member's profile, as stored in Firestore under users/{id}. */
export interface User {
  id: string;
  name: string;
  /** Unique, lowercase: letters, numbers, dots and underscores. */
  handle: string;
  bio: string;
  /** Uploaded profile photo; without one, initials on a color picked from the id. */
  photo?: UserPhoto;
  /** One of Iris's framed artworks (an ART_EMOJI id), used as the profile picture when there is no photo. */
  avatarArt?: string;
  /** Favorite artwork shown as the profile banner until they upload their own. */
  bannerArtworkId?: string;
  /** Uploaded banner. */
  banner?: UserPhoto;
  /** How they arranged their gallery wall (see GalleryWall). */
  wallLayout?: { order: string[]; sizes: Record<string, number> };
  /** Exhibition ids on their Want to see list. */
  want?: string[];
  createdAt: string;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  kind: 'museum' | 'gallery';
  lat?: number;
  lng?: number;
}

export interface Artwork {
  id: string;
  title: string;
  artist: string;
  year: string;
  /** width / height */
  aspect: number;
  /** Bundled public-domain image; when missing, a stand-in is drawn from the palette. */
  image?: number;
  palette: string[];
  /** Not a real work: stands in for an artist when the show's checklist isn't known. */
  standIn?: boolean;
}

export interface Exhibition {
  id: string;
  title: string;
  venueId: string;
  artworkIds: string[];
  tags: string[];
  /** ISO dates; both omitted for permanent-collection displays. */
  opens?: string;
  closes?: string;
  blurb: string;
  /** Added by a user because it wasn't listed yet; pending review. */
  userAdded?: boolean;
  /** A temporary show whose run dates haven't been entered yet (not a permanent collection). */
  datesPending?: boolean;
  /** Where the listing came from (e.g. its Artforum Artguide page). */
  source?: string;
  /** The show's preview image as the gallery publishes it on its own site (loaded from there, credited). Beta only. */
  image?: string;
  /** The gallery's page for the show, where `image` came from. */
  imageLink?: string;
}

/** A photo the user took or picked, shown instead of the collection image. */
export interface UserPhoto {
  uri: string;
  width: number;
  height: number;
}

/** One of the user's photos on a visit, with the work it shows. */
export interface PostPhoto {
  photo: UserPhoto;
  artworkTitle: string;
  artistName: string;
}

export interface Comment {
  id: string;
  userId: string;
  text: string;
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  exhibitionId: string;
  artworkId: string;
  status: 'seen' | 'want';
  verdict?: Verdict;
  caption: string;
  tags: string[];
  /** Count per reaction; regular emoji are always present, art emoji only once someone picks them. */
  reactions: Record<string, number>;
  myReaction?: ReactionKey;
  /** Who reacted, with what and when (for Activity). */
  reactedBy?: Record<string, { key: ReactionKey; at: string }>;
  comments: Comment[];
  createdAt: string;
  /** The user's own photos, first one is the cover; without any, the artwork's collection image is shown. */
  photos?: PostPhoto[];
  /** When they went (ISO date); defaults to the day it was logged. */
  visitedAt?: string;
  /** Friends who went with them. */
  withUserIds?: string[];
  /** The show's title as the user wrote it (e.g. "Lee Krasner at The Met"); falls back to the listed exhibition title. */
  showTitle?: string;
  /** The museum or gallery as the user wrote it; falls back to the listed venue. */
  venueName?: string;
  /** What the user says the pictured work is, when it differs from the catalog's artwork. */
  artworkTitle?: string;
  artistName?: string;
}
