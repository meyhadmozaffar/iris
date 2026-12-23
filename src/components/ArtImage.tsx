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

/** "Gottlieb/Rothko: The Surrealist Years" → "The Surrealist Years" when the artists are already shown above it. */
const posterTitle = (title: string, artists: string) => {
  const m = title.match(/^(.{2,60}?):\s+(.{3,})$/);
  const first = artists.split(/[ ,]/).filter(Boolean).pop() ?? '';
  return m && first && m[1].toLowerCase().includes(first.toLowerCase()) ? m[2] : title;
};

/** An exhibition-poster stand-in: artists, title and gallery set in the work's colours, scaled to the space. */
function Poster({ artwork, show }: { artwork: Artwork; show?: Exhibition }) {
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width));
  const [bg, mid, soft, light] = artwork.palette;
  const artists = show ? showArtists(show) : artwork.artist;
  const title = show ? posterTitle(show.title, artists) : artwork.title;
  const venue = show ? venueById[show.venueId]?.name : undefined;
  const surname = (artists || title).split(/,| and |&|\//)[0].trim().split(' ').pop();
  const tiny = w > 0 && w < 100;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: bg, padding: Math.max(6, w * 0.08), justifyContent: 'space-between' }]} onLayout={onLayout}>
      {/* Two soft shapes, like works hung on a wall. */}
      <View style={{ position: 'absolute', right: -w * 0.2, top: -w * 0.2, width: w * 0.66, height: w * 0.66, borderRadius: w, backgroundColor: mid, opacity: 0.5 }} />
      <View style={{ position: 'absolute', right: w * 0.12, top: w * 0.26, width: w * 0.18, height: w * 0.18, borderRadius: w, backgroundColor: soft, opacity: 0.75 }} />
      {tiny && (
        <Text style={{ color: light, fontFamily: fonts.serif, fontWeight: '700', fontSize: Math.max(10, w * 0.19), marginTop: 'auto' }} numberOfLines={2}>
          {surname}
        </Text>
      )}
      {w > 0 && !tiny && (
        <>
          <Text style={{ color: soft, fontWeight: '800', fontSize: Math.max(9, Math.min(w * 0.05, 13)), letterSpacing: 1, textTransform: 'uppercase', maxWidth: '68%' }} numberOfLines={2}>
            {artists}
          </Text>
          <View>
            <Text style={{ color: light, fontFamily: fonts.serif, fontWeight: '700', fontSize: Math.max(13, Math.min(w * 0.1, 30)), lineHeight: Math.max(16, Math.min(w * 0.118, 35)) }} numberOfLines={4}>
              {title}
            </Text>
            {venue && (
              <Text style={{ color: soft, fontSize: Math.max(9, Math.min(w * 0.045, 14)), marginTop: Math.max(3, w * 0.025) }} numberOfLines={1}>
                {venue}
              </Text>
            )}
          </View>
        </>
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
