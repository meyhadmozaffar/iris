import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Artwork, Post, UserPhoto } from '../data/types';
import { AUTO_LABEL, canAuto, Favorite, FAVORITE_KINDS, FavoriteKind, isWork, KIND_COLOR, plain, POSTER_COLORS, PosterColor } from '../favorites';
import { artworkById, exhibitionById, postVenueName } from '../store';
import { fonts, shadow } from '../theme';
import { ArtImage, fitText } from './ArtImage';
import { cityStampFor } from './CityStamp';

export const kindOf = (key: FavoriteKind) => FAVORITE_KINDS.find((k) => k.key === key)!;

/** What the poster says it is: "Favorite artist", or "Most-logged artist" when it updates itself. */
export const labelOf = (f: Favorite) => (f.auto && canAuto(f.kind) ? AUTO_LABEL[f.kind] : kindOf(f.kind).label);

/** Every photo on a person's visits, with the work it shows and where it was taken. */
const visitPhotos = (posts: Post[]) =>
  posts.flatMap((p) => (p.photos ?? []).map((x) => ({ photo: x.photo, title: plain(x.artworkTitle), artist: plain(x.artistName), venue: plain(postVenueName(p)) })));

/** A favorite's picture: the one they added, else their visit photo of it, else a public-domain image that comes with Iris. */
function pictureOf(favorite: Favorite, posts: Post[]): { photo?: UserPhoto; artwork?: Artwork } {
  if (favorite.photo) return { photo: favorite.photo };
  const name = plain(favorite.name);
  const by = plain(favorite.by ?? '');
  const photos = visitPhotos(posts);
  const bundled = Object.values(artworkById).filter((a) => a.image);
  if (isWork(favorite.kind)) {
    const same = (title: string, artist: string) => title === name && (!by || artist === by);
    return { photo: photos.find((p) => same(p.title, p.artist))?.photo, artwork: bundled.find((a) => same(plain(a.title), plain(a.artist))) };
  }
  if (favorite.kind === 'artist') return { photo: photos.find((p) => p.artist === name)?.photo, artwork: bundled.find((a) => plain(a.artist) === name) };
  if (favorite.kind === 'place') return { photo: photos.find((p) => p.venue === name)?.photo };
  if (favorite.kind === 'genre') {
    const show = Object.values(exhibitionById).find((e) => artworkById[e.artworkIds[0]]?.image && e.tags.some((t) => plain(t) === name));
    return { artwork: show && artworkById[show.artworkIds[0]] };
  }
  return {};
}

const stampOf = (favorite: Favorite) => (favorite.kind === 'city' && !favorite.photo ? cityStampFor(favorite.name) : undefined);

/** The background a poster has: the one they picked, else cream around a framed picture, else its category's color. */
export function posterColor(favorite: Favorite, posts: Post[], matted?: boolean): PosterColor {
  if (favorite.color) return favorite.color;
  const { photo, artwork } = pictureOf(favorite, posts);
  return matted && (photo || artwork || stampOf(favorite)) ? 'cream' : KIND_COLOR[favorite.kind];
}

/**
 * A favorite as an exhibition poster. `matted` frames the picture with a border of the background color; otherwise the picture
 * runs to the edges above a block of color. Without a picture, the name fills the poster. `compact` leaves only the
 * picture and name, for the small row on a profile.
 */
export function FavoritePoster({ favorite, posts, matted, compact }: { favorite: Favorite; posts: Post[]; matted?: boolean; compact?: boolean }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const { photo, artwork } = useMemo(() => pictureOf(favorite, posts), [favorite, posts]);
  const stamp = stampOf(favorite);
  const pictured = !!photo || !!artwork;
  const own = POSTER_COLORS[KIND_COLOR[favorite.kind]];
  const paper = posterColor(favorite, posts, matted);
  const color = POSTER_COLORS[paper];
  const onPaper = !!matted && (pictured || !!stamp);
  // On cream, the smaller text takes the category's color when it's dark enough to read.
  const ink = paper === 'cream' ? { ink: color.ink, soft: own.ink === '#FFFFFF' ? own.bg : own.soft } : color;

  const { w, h } = box;
  const pad = Math.round(w * 0.07);
  const small = Math.max(9, w * 0.056);
  // Room for the name: a third of the poster under a picture, or most of it when there is none.
  const room = h * (pictured || stamp ? (compact ? 0.3 : 0.24) : compact ? 0.8 : 0.6);
  const name = w > 0 ? (fitText(favorite.name, (w - pad * 2) * 0.92, room, w * (pictured || stamp ? 0.13 : 0.19), 9) ?? { size: compact ? 9 : 11, lineHeight: compact ? 11 : 13 }) : null;
  const blank: Artwork = { id: `favorite-${favorite.name}`, title: favorite.name, artist: favorite.by ?? '', year: '', aspect: 1, palette: [color.bg, color.bg, color.soft, color.ink] };

  const label = (
    <Text style={[styles.label, { color: ink.soft, fontSize: small }]} numberOfLines={2}>
      {labelOf(favorite)}
    </Text>
  );
  const picture = pictured ? (
    <ArtImage artwork={artwork && !photo ? artwork : blank} photo={photo} style={styles.fill} />
  ) : stamp ? (
    <View style={[styles.fill, styles.centre, { backgroundColor: onPaper && !favorite.color ? own.bg : undefined }]}>
      <Image source={stamp.image} style={{ width: '90%', height: '90%' }} contentFit="contain" />
    </View>
  ) : null;

  return (
    <View style={[styles.poster, { backgroundColor: color.bg }]} onLayout={({ nativeEvent: { layout } }) => setBox({ w: layout.width, h: layout.height })}>
      {!!name && (
        <>
          {!compact && (onPaper || !picture) ? <View style={{ padding: pad, paddingBottom: pad * 0.7 }}>{label}</View> : null}
          {picture && <View style={[styles.fill, onPaper && { marginHorizontal: pad, marginTop: compact ? pad : 0 }]}>{picture}</View>}
          <View style={[{ padding: pad, gap: 2 }, !picture && styles.bottom]}>
            {!compact && !onPaper && picture ? label : null}
            <Text style={[styles.name, { color: ink.ink, fontSize: name.size, lineHeight: name.lineHeight }]} numberOfLines={Math.max(1, Math.floor(room / name.lineHeight))}>
              {favorite.name}
            </Text>
            {!compact && !!favorite.by && (
              <Text style={{ color: ink.soft, fontSize: small + 1, fontWeight: '600' }} numberOfLines={1}>
                {favorite.by}
              </Text>
            )}
          </View>
        </>
      )}
    </View>
  );
}

export const POSTER_ASPECT = 2 / 3;

const styles = StyleSheet.create({
  poster: { width: '100%', aspectRatio: POSTER_ASPECT, borderRadius: 3, overflow: 'hidden', ...shadow },
  fill: { flex: 1, width: undefined },
  centre: { alignItems: 'center', justifyContent: 'center' },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  label: { fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
  name: { fontFamily: fonts.serif, fontWeight: '700' },
});
