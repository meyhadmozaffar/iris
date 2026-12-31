import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { CITY_EMOJI } from '../data/cities';
import { Artwork, Post, User, UserPhoto } from '../data/types';
import { cleanFavorites, Favorite, FAVORITE_KINDS, FavoriteKind, GENRES, MAX_FAVORITES, plain, sameFavorite, searchChoices, withFavorite } from '../favorites';
import { haptics } from '../feedback';
import { artworkById, exhibitionById, postVenueName, postWork, useStore, venueById } from '../store';
import { colors, fonts, noWebOutline, radius } from '../theme';
import { ArtImage } from './ArtImage';
import { cityStampFor } from './CityStamp';
import { Sheet } from './Sheet';
import { useToast } from './Toast';
import { Chip } from './ui';

const kindOf = (key: FavoriteKind) => FAVORITE_KINDS.find((k) => k.key === key)!;
const NOT_AN_ARTIST = /^(unknown|group (exhibition|show)|various|untitled)/i;

/** Every photo on a person's visits, with the work it shows and where it was taken. */
const visitPhotos = (posts: Post[]) =>
  posts.flatMap((p) => (p.photos ?? []).map((x) => ({ photo: x.photo, title: plain(x.artworkTitle), artist: plain(x.artistName), venue: plain(postVenueName(p)) })));

/** A favorite's picture: the person's own photo of it if they have one, else a public-domain image that comes with Iris. */
function pictureOf(favorite: Favorite, posts: Post[]): { photo?: UserPhoto; artwork?: Artwork } {
  const name = plain(favorite.name);
  const by = plain(favorite.by ?? '');
  const photos = visitPhotos(posts);
  const bundled = Object.values(artworkById).filter((a) => a.image);
  switch (favorite.kind) {
    case 'painting': {
      const same = (title: string, artist: string) => title === name && (!by || artist === by);
      return { photo: photos.find((p) => same(p.title, p.artist))?.photo, artwork: bundled.find((a) => same(plain(a.title), plain(a.artist))) };
    }
    case 'artist':
      return { photo: photos.find((p) => p.artist === name)?.photo, artwork: bundled.find((a) => plain(a.artist) === name) };
    case 'place':
      return { photo: photos.find((p) => p.venue === name)?.photo };
    case 'genre': {
      const show = Object.values(exhibitionById).find((e) => artworkById[e.artworkIds[0]]?.image && e.tags.some((t) => plain(t) === name));
      return { artwork: show && artworkById[show.artworkIds[0]] };
    }
    default:
      return {};
  }
}

/** Things to choose from: what's on the person's own visits first, then what Iris knows. */
function choicesFor(kind: FavoriteKind, posts: Post[]): Favorite[] {
  const list: Favorite[] = [];
  const add = (name: string, by?: string) => name.trim() && list.push({ kind, name: name.trim(), ...(by?.trim() && { by: by.trim() }) });
  const works = [
    ...posts.flatMap((p) => (p.photos?.length ? p.photos.map((x) => ({ title: x.artworkTitle, artist: x.artistName })) : artworkById[p.artworkId]?.standIn ? [] : [postWork(p)])),
    ...Object.values(artworkById).filter((a) => !a.standIn),
  ];
  if (kind === 'painting') works.filter((w) => !/^untitled$/i.test(w.title.trim())).forEach((w) => add(w.title, NOT_AN_ARTIST.test(w.artist) ? undefined : w.artist));
  if (kind === 'artist') [...works, ...Object.values(artworkById)].filter((w) => !NOT_AN_ARTIST.test(w.artist)).forEach((w) => add(w.artist));
  if (kind === 'place') [...posts.map(postVenueName), ...Object.values(venueById).map((v) => v.name)].forEach((n) => add(n));
  if (kind === 'genre') GENRES.forEach((g) => add(g));
  if (kind === 'city') {
    const seen = posts.map((p) => cityStampFor(venueById[exhibitionById[p.exhibitionId].venueId].city)?.city ?? '');
    [...seen, ...CITY_EMOJI.map((c) => c.city)].forEach((c) => add(c));
  }
  const found = new Set<string>();
  return list.filter((f) => {
    const key = `${plain(f.name)}|${plain(f.by ?? '')}`;
    return !found.has(key) && !!found.add(key);
  });
}

function Tile({ favorite, posts }: { favorite: Favorite; posts: Post[] }) {
  const { photo, artwork } = useMemo(() => pictureOf(favorite, posts), [favorite, posts]);
  const stamp = favorite.kind === 'city' ? cityStampFor(favorite.name) : undefined;
  if (photo || artwork) {
    const blank: Artwork = { id: `favorite-${favorite.name}`, title: favorite.name, artist: favorite.by ?? '', year: '', aspect: 1, palette: [colors.iris200, colors.iris300, colors.iris400, colors.iris100] };
    return <ArtImage artwork={artwork ?? blank} photo={photo} style={styles.picture} />;
  }
  return (
    <View style={[styles.picture, styles.plainTile]}>
      {stamp ? <Image source={stamp.image} style={styles.stamp} contentFit="contain" /> : <Ionicons name={kindOf(favorite.kind).icon} size={28} color={colors.iris700} />}
    </View>
  );
}

/** Four favorites under the profile photo. The owner taps a box to fill or change it; visitors see only the filled ones. */
export function Favorites({ user, isMe, posts }: { user: User; isMe: boolean; posts: Post[] }) {
  const [editing, setEditing] = useState<number>();
  const favorites = useMemo(() => cleanFavorites(user.favorites), [user.favorites]);
  if (!isMe && !favorites.length) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Favorites</Text>
      <View style={styles.row}>
        {Array.from({ length: MAX_FAVORITES }, (_, i) => {
          const favorite = favorites[i];
          if (!favorite) {
            // Keeps the filled boxes the same size on other people's profiles.
            if (!isMe) return <View key={i} style={styles.box} />;
            return (
              <Pressable key={i} style={styles.box} onPress={() => setEditing(i)} accessibilityRole="button" accessibilityLabel={`Add favorite ${i + 1}`}>
                <View style={[styles.picture, styles.empty]}>
                  <Ionicons name="add" size={26} color={colors.iris500} />
                </View>
              </Pressable>
            );
          }
          const label = kindOf(favorite.kind).label;
          return (
            <Pressable
              key={i}
              style={styles.box}
              disabled={!isMe}
              onPress={() => setEditing(i)}
              accessibilityRole={isMe ? 'button' : undefined}
              accessibilityLabel={`Favorite ${label.toLowerCase()}: ${favorite.name}${favorite.by ? ` by ${favorite.by}` : ''}`}
              accessibilityHint={isMe ? 'Change or remove it' : undefined}
            >
              <Tile favorite={favorite} posts={posts} />
              <Text style={styles.kind} numberOfLines={2}>{label}</Text>
              <Text style={styles.name} numberOfLines={3}>{favorite.name}</Text>
            </Pressable>
          );
        })}
      </View>
      {editing !== undefined && <FavoriteSheet index={Math.min(editing, favorites.length)} favorites={favorites} posts={posts} onClose={() => setEditing(undefined)} />}
    </View>
  );
}

function FavoriteSheet({ index, favorites, posts, onClose }: { index: number; favorites: Favorite[]; posts: Post[]; onClose: () => void }) {
  const { setFavorites } = useStore();
  const toast = useToast();
  const current = favorites[index];
  const [kind, setKind] = useState<FavoriteKind | undefined>(current?.kind);
  const [typed, setTyped] = useState('');
  const choices = useMemo(() => (kind ? choicesFor(kind, posts) : []), [kind, posts]);
  const matches = searchChoices(choices, typed);
  const own = typed.trim();
  const exact = matches.some((m) => plain(m.name) === plain(own));

  const save = (next?: Favorite) => {
    setFavorites(withFavorite(favorites, index, next));
    haptics.success();
    onClose();
    toast({ message: next ? `Favorite ${kindOf(next.kind).label.toLowerCase()}: ${next.name}` : 'Favorite removed', icon: 'star', actionLabel: 'Undo', onAction: () => setFavorites(favorites) });
  };

  return (
    <Sheet
      tall
      title={current ? 'Change favorite' : 'Add a favorite'}
      onClose={onClose}
      top={
        <View style={{ paddingBottom: 10 }}>
          <Text style={styles.label}>Favorite…</Text>
          <View style={styles.chips}>
            {FAVORITE_KINDS.map((k) => (
              <Chip key={k.key} label={k.label} active={kind === k.key} onPress={() => { haptics.tap(); setKind(k.key); setTyped(''); }} />
            ))}
          </View>
          {kind && (
            <TextInput key={kind} onChangeText={setTyped} placeholder={kindOf(kind).ask} placeholderTextColor={colors.muted} style={styles.input} maxLength={100} autoCorrect={false} accessibilityLabel={kindOf(kind).ask} />
          )}
        </View>
      }
      footer={
        current && (
          <Pressable onPress={() => save()} style={styles.remove} accessibilityRole="button">
            <Text style={styles.removeText}>Remove {current.name}</Text>
          </Pressable>
        )
      }
    >
      {kind && !!own && !exact && <Choice name={`Use “${own}”`} onPress={() => save({ kind, name: own })} />}
      {matches.map((m) => (
        <Choice key={`${m.name}|${m.by ?? ''}`} name={m.name} detail={m.by} chosen={!!current && sameFavorite(m, current)} onPress={() => save(m)} />
      ))}
    </Sheet>
  );
}

function Choice({ name, detail, chosen, onPress }: { name: string; detail?: string; chosen?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.choice} accessibilityRole="button" accessibilityState={{ selected: !!chosen }}>
      <View style={{ flex: 1 }}>
        <Text style={styles.choiceName}>{name}</Text>
        {!!detail && <Text style={styles.choiceDetail}>{detail}</Text>}
      </View>
      {chosen && <Ionicons name="checkmark" size={20} color={colors.iris700} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: 16, marginTop: 22 },
  heading: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink, fontWeight: '700', marginBottom: 10 },
  row: { flexDirection: 'row', gap: 8, width: '100%', maxWidth: 560 },
  box: { flex: 1, minWidth: 0 },
  picture: { width: '100%', aspectRatio: 0.72, borderRadius: radius.sm, overflow: 'hidden' },
  plainTile: { backgroundColor: colors.iris100, alignItems: 'center', justifyContent: 'center' },
  stamp: { width: '84%', aspectRatio: 1 },
  empty: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.iris300, backgroundColor: colors.white },
  kind: { color: colors.muted, fontSize: 11, marginTop: 6 },
  name: { color: colors.ink, fontSize: 13, lineHeight: 17, fontWeight: '700', marginTop: 1 },
  label: { fontWeight: '800', color: colors.ink, marginTop: 8, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { marginTop: 14, backgroundColor: colors.iris50, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink, ...noWebOutline },
  choice: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  choiceName: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  choiceDetail: { color: colors.muted, fontSize: 13, marginTop: 1 },
  remove: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  removeText: { color: '#B3261E', fontWeight: '700', fontSize: 15 },
});
