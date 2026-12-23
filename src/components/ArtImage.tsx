import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { Artwork, Exhibition, Post, UserPhoto } from '../data/types';
import { usePhotoUri } from '../firebase/photos';
import { artworkById, exhibitionForArtwork, useStore, venueById } from '../store';
import { fonts } from '../theme';

/** Width / height of what a post shows: the user's photo if they added one, else the artwork. */
export const postAspect = (post: Post, artwork: Artwork) => {
  const cover = post.photos?.[0]?.photo;
  return cover ? cover.width / cover.height : artwork.aspect;
};

/**
 * What a picture of `artwork` shows, in order: the user's photo, a bundled public-domain image,
 * the gallery's own preview image for the show (stand-in works only), or a poster made from the
 * show's title, artists and gallery.
 */
export function ArtImage({ artwork, photo, style }: { artwork: Artwork; photo?: UserPhoto; style?: StyleProp<ViewStyle> }) {
  const [failed, setFailed] = useState<string>();
  const show = artwork.standIn ? exhibitionForArtwork(artwork.id) : undefined;
  const remote = !photo && !artwork.image && show?.image ? show.image : undefined;
  const identity = photo?.uri ?? remote ?? artwork.id;
  const photoUri = usePhotoUri(photo?.uri);
  // A saved photo shows the artwork's colors until it has downloaded.
  const source = photo ? (photoUri ? { uri: photoUri } : undefined) : (artwork.image ?? (remote ? { uri: remote } : undefined));
  const loaded = !!source && failed !== identity;
  const credit = remote && show ? venueById[show.venueId]?.name : undefined;
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: artwork.palette[0] }, style]}>
      {artwork.standIn && !photo && !loaded && <Poster artwork={artwork} show={show} />}
      {loaded && (
        <Image
          source={source}
          // Explicit size: on web, a bundled image otherwise takes its pixel dimensions.
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          contentFit="cover"
          cachePolicy={remote ? 'disk' : 'memory'}
          allowDownscaling
          recyclingKey={identity}
          onError={() => setFailed(identity)}
          accessibilityLabel={credit ? `${show!.title}, image courtesy ${credit}` : `${artwork.title} by ${artwork.artist}`}
        />
      )}
    </View>
  );
}

/** "Gottlieb, Rothko" from a show's works (stand-ins carry the artist's name). */
export const showArtists = (show: Exhibition) => {
  const names = [...new Set(show.artworkIds.map((id) => artworkById[id]?.artist).filter((n): n is string => !!n && n !== 'Unknown'))];
  return names.length > 3 ? `${names.slice(0, 3).join(', ')} and others` : names.join(', ');
};

/** Largest font size at which `text` wraps into the box without splitting a word (null if even `min` doesn't fit). */
export function fitText(text: string, width: number, height: number, max: number, min = 10, charWidth = 0.56, leading = 1.14) {
  const words = text.split(/\s+/).filter(Boolean);
  for (let size = Math.floor(max); size >= min; size--) {
    const perLine = Math.floor(width / (size * charWidth));
    if (perLine < 1 || words.some((w) => w.length > perLine)) continue;
    let lines = 1;
    let used = 0;
    for (const w of words) {
      const need = used ? used + 1 + w.length : w.length;
      if (need > perLine) {
        lines++;
        used = w.length;
      } else used = need;
    }
    if (lines * size * leading <= height) return { size, lineHeight: Math.ceil(size * leading) };
  }
  return null;
}

/**
 * A plain cover for shows without a picture: one colour, with the whole show title set as large as it fits,
 * the artists above it and the gallery below. Replaced by a visitor's photo once someone posts one.
 */
function Poster({ artwork, show }: { artwork: Artwork; show?: Exhibition }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) });
  const { w, h } = box;
  const [bg, , soft, light] = artwork.palette;
  const title = show?.title ?? artwork.title;
  const artists = show ? showArtists(show) : artwork.artist;
  const venue = show ? venueById[show.venueId]?.name : undefined;
  const small = w > 0 && w < 120;
  const pad = Math.max(6, Math.round(w * 0.08));
  const artistSize = Math.max(9, Math.min(w * 0.045, 13));
  const venueSize = Math.max(9, Math.min(w * 0.042, 14));
  // Small tiles: the title alone. Larger ones also get the artists and gallery, room permitting.
  const extras = small ? 0 : artistSize * 1.5 + (venue ? venueSize * 1.6 : 0) + 8;
  const fit = w > 0 ? fitText(title, w - pad * 2, h - pad * 2 - extras, Math.min(34, w * (small ? 0.2 : 0.11)), small ? 6 : 10) : null;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: bg, padding: pad, justifyContent: 'flex-end' }]} onLayout={onLayout}>
      {!small && !!artists && !!fit && (
        <Text style={{ color: soft, fontWeight: '800', fontSize: artistSize, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4 }} numberOfLines={1}>
          {artists}
        </Text>
      )}
      {fit && <Text style={{ color: light, fontFamily: fonts.serif, fontWeight: '700', fontSize: fit.size, lineHeight: fit.lineHeight }}>{title}</Text>}
      {!small && venue && !!fit && (
        <Text style={{ color: soft, fontSize: venueSize, marginTop: 4 }} numberOfLines={1}>
          {venue}
        </Text>
      )}
    </View>
  );
}

/** Visitors' photos of a show, newest visit first (one per visit unless `all`). */
export function showPhotos(posts: Post[], exhibitionId: string, all = false): UserPhoto[] {
  return posts
    .filter((p) => p.exhibitionId === exhibitionId && p.status === 'seen' && p.photos?.length)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .flatMap((p) => (all ? p.photos!.map((x) => x.photo) : [p.photos![0].photo]));
}

/** True when a show has a picture of its own (a public-domain work or the gallery's image). */
export const hasOwnImage = (show: Exhibition) => !!show.image || !!artworkById[show.artworkIds[0]]?.image;

/**
 * A show's picture wherever the show itself is listed (cards, pickers, search): its own image if it has one,
 * otherwise the newest visitor photo, otherwise a poster.
 */
export function ShowImage({ exhibition, style }: { exhibition: Exhibition; style?: StyleProp<ViewStyle> }) {
  const { posts } = useStore();
  const photo = useMemo(() => (hasOwnImage(exhibition) ? undefined : showPhotos(posts, exhibition.id)[0]), [posts, exhibition]);
  return <ArtImage artwork={artworkById[exhibition.artworkIds[0]]} photo={photo} style={style} />;
}
