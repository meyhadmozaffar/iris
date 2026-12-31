import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PHOTO_UPLOADS } from '../config';
import { CITY_EMOJI } from '../data/cities';
import { Post, User } from '../data/types';
import { cleanFavorites, Favorite, FAVORITE_KINDS, FavoriteKind, GENRES, isWork, MAX_FAVORITES, plain, POSTER_COLORS, PosterColor, sameFavorite, searchChoices, withFavorite } from '../favorites';
import { haptics } from '../feedback';
import { artworkById, exhibitionById, postVenueName, postWork, useStore, venueById } from '../store';
import { colors, fonts, noWebOutline, radius } from '../theme';
import { cityStampFor } from './CityStamp';
import { FavoritePoster, kindOf, POSTER_ASPECT, posterColor } from './FavoritePoster';
import { Sheet } from './Sheet';
import { useToast } from './Toast';
import { Chip } from './ui';

const NOT_AN_ARTIST = /^(unknown|group (exhibition|show)|various|untitled)/i;

/** Things to choose from: what's on the person's own visits first, then what Iris knows. */
function choicesFor(kind: FavoriteKind, posts: Post[]): Favorite[] {
  const list: Favorite[] = [];
  const add = (name: string, by?: string) => name.trim() && list.push({ kind, name: name.trim(), ...(by?.trim() && { by: by.trim() }) });
  const works = [
    ...posts.flatMap((p) => (p.photos?.length ? p.photos.map((x) => ({ title: x.artworkTitle, artist: x.artistName })) : artworkById[p.artworkId]?.standIn ? [] : [postWork(p)])),
    ...Object.values(artworkById).filter((a) => !a.standIn),
  ];
  if (isWork(kind)) works.filter((w) => !/^untitled$/i.test(w.title.trim())).forEach((w) => add(w.title, NOT_AN_ARTIST.test(w.artist) ? undefined : w.artist));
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

/** The category under a poster. The heading already says "Favorites". */
const captionOf = (kind: FavoriteKind) => kindOf(kind).label.replace(/^Favorite (.)/, (_, c: string) => c.toUpperCase());

/** Four small posters under the profile photo. The owner taps one to fill or change it; visitors see only the filled ones. */
export function Favorites({ user, isMe, posts }: { user: User; isMe: boolean; posts: Post[] }) {
  const [editing, setEditing] = useState<number>();
  const favorites = useMemo(() => cleanFavorites(user.favorites), [user.favorites]);
  if (!isMe && !favorites.length) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Favorites</Text>
      <View style={styles.grid}>
        {Array.from({ length: isMe ? MAX_FAVORITES : favorites.length }, (_, i) => {
          const favorite = favorites[i];
          if (!favorite) {
            return (
              <Pressable key={i} style={[styles.box, styles.empty]} onPress={() => setEditing(i)} accessibilityRole="button" accessibilityLabel={`Add favorite ${i + 1}`}>
                <Ionicons name="add" size={26} color={colors.iris500} />
              </Pressable>
            );
          }
          return (
            <Pressable
              key={i}
              style={styles.box}
              disabled={!isMe}
              onPress={() => setEditing(i)}
              accessibilityRole={isMe ? 'button' : undefined}
              accessibilityLabel={`${kindOf(favorite.kind).label}: ${favorite.name}${favorite.by ? ` by ${favorite.by}` : ''}`}
              accessibilityHint={isMe ? 'Change or remove it' : undefined}
            >
              <FavoritePoster favorite={favorite} posts={posts} matted={i % 2 === 1} compact />
              <Text style={styles.kind} numberOfLines={3}>{captionOf(favorite.kind)}</Text>
            </Pressable>
          );
        })}
      </View>
      {editing !== undefined && <FavoriteSheet index={Math.min(editing, favorites.length)} favorites={favorites} posts={posts} onClose={() => setEditing(undefined)} />}
    </View>
  );
}

/** Pick a category, then what it is, then see the poster and add a photo if you like. */
function FavoriteSheet({ index, favorites, posts, onClose }: { index: number; favorites: Favorite[]; posts: Post[]; onClose: () => void }) {
  const { setFavorites } = useStore();
  const toast = useToast();
  const current = favorites[index];
  const [kind, setKind] = useState<FavoriteKind | undefined>(current?.kind);
  const [typed, setTyped] = useState('');
  /** What's been picked, shown as a poster before it's saved. */
  const [draft, setDraft] = useState<Favorite | undefined>(current);
  const [saving, setSaving] = useState(false);
  // Shown in the panel itself: a toast would be hidden behind it on a phone.
  const [problem, setProblem] = useState('');
  const choices = useMemo(() => (kind ? choicesFor(kind, posts) : []), [kind, posts]);
  const matches = searchChoices(choices, typed);
  const own = typed.trim();
  const exact = matches.some((m) => plain(m.name) === plain(own));

  const save = async (next?: Favorite) => {
    if (saving) return;
    setSaving(true);
    setProblem('');
    try {
      await setFavorites(withFavorite(favorites, index, next));
      haptics.success();
      onClose();
      toast({
        message: next ? `Saved: ${next.name}` : 'Favorite removed',
        icon: 'star',
        actionLabel: 'Undo',
        onAction: () => setFavorites(favorites).catch(() => toast({ message: 'Couldn’t undo that. Try again.', icon: 'alert-circle-outline' })),
      });
    } catch {
      setSaving(false);
      setProblem('Couldn’t save this. Check your connection and try again.');
    }
  };

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
      const a = result.assets?.[0];
      if (result.canceled || !a) return;
      setDraft((d) => d && { ...d, photo: { uri: a.uri, width: a.width || 3, height: a.height || 4 } });
    } catch {
      setProblem('Couldn’t open your photos. Try again.');
    }
  };

  const choose = (favorite: Favorite) => {
    haptics.tap();
    setDraft(favorite);
    setTyped('');
  };
  const restart = () => {
    setDraft(undefined);
    setKind(undefined);
    setTyped('');
  };

  if (draft) {
    const color = posterColor(draft, posts, index % 2 === 1);
    return (
      <Sheet
        tall
        title={current ? 'Your favorite' : 'Your poster'}
        onClose={onClose}
        footer={
          <View>
            {!!problem && <Text style={styles.problem} accessibilityLiveRegion="polite">{problem}</Text>}
            <Pressable onPress={() => save(draft)} disabled={saving} style={styles.save} accessibilityRole="button">
              {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>Save to profile</Text>}
            </Pressable>
          </View>
        }
      >
        <View style={styles.preview}>
          <View style={{ width: 210 }}>
            <FavoritePoster favorite={draft} posts={posts} matted={index % 2 === 1} />
          </View>
          <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel="Background color">
            {(Object.keys(POSTER_COLORS) as PosterColor[]).map((c) => {
              const on = c === color;
              return (
                <Pressable key={c} onPress={() => { haptics.tap(); setDraft({ ...draft, color: c }); }} style={[styles.ring, on && styles.ringOn]} accessibilityRole="radio" aria-checked={on} accessibilityLabel={`${c} background`}>
                  <View style={[styles.swatch, { backgroundColor: POSTER_COLORS[c].bg }]}>{on && <Ionicons name="checkmark" size={18} color={POSTER_COLORS[c].ink} />}</View>
                </Pressable>
              );
            })}
          </View>
          {PHOTO_UPLOADS && <Action icon="image-outline" label={draft.photo ? 'Change photo' : 'Add your own photo'} onPress={pickPhoto} />}
          {draft.photo && <Action icon="close" label="Remove photo" onPress={() => setDraft({ ...draft, photo: undefined })} />}
          <Action icon="swap-horizontal" label="Choose something else" onPress={restart} />
          {current && <Action icon="trash-outline" label="Remove from favorites" danger onPress={() => save()} />}
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet
      tall
      title={current ? 'Change favorite' : 'Add a favorite'}
      onClose={onClose}
      top={
        <View style={{ paddingBottom: 10 }}>
          <Text style={styles.label}>{kind ? 'Category' : 'Pick a category'}</Text>
          <View style={styles.chips}>
            {/* Once one is picked the rest fold away, leaving room for the list. */}
            {FAVORITE_KINDS.filter((k) => !kind || k.key === kind).map((k) => (
              <Chip key={k.key} label={k.chip} active={kind === k.key} onPress={() => { haptics.tap(); setKind(kind ? undefined : k.key); setTyped(''); }} />
            ))}
            {kind && <Chip label="Change" onPress={() => { setKind(undefined); setTyped(''); }} />}
          </View>
          {kind && (
            <TextInput key={kind} onChangeText={setTyped} placeholder={kindOf(kind).ask} placeholderTextColor={colors.muted} style={styles.input} maxLength={100} autoCorrect={false} accessibilityLabel={kindOf(kind).ask} />
          )}
        </View>
      }
    >
      {kind && !!own && !exact && <Choice name={`Use “${own}”`} onPress={() => choose({ kind, name: own })} />}
      {matches.map((m) => (
        <Choice key={`${m.name}|${m.by ?? ''}`} name={m.name} detail={m.by} chosen={!!current && sameFavorite(m, current)} onPress={() => choose(m)} />
      ))}
      {kind === 'spot' && !own && <Text style={styles.hint}>Type the room, bench or corner you love, and add a photo of it next.</Text>}
    </Sheet>
  );
}

function Action({ icon, label, onPress, danger }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; danger?: boolean }) {
  const color = danger ? '#B3261E' : colors.iris700;
  return (
    <Pressable onPress={onPress} style={styles.action} accessibilityRole="button">
      <Ionicons name={icon} size={18} color={color} />
      <Text style={{ color, fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </Pressable>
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
  // One slim row, so the gallery wall below stays the focus.
  grid: { flexDirection: 'row', gap: 5, maxWidth: 600 },
  box: { width: '23%', flexGrow: 1, maxWidth: '25%' },
  kind: { color: colors.muted, fontSize: 11, lineHeight: 14, marginTop: 6 },
  empty: { aspectRatio: POSTER_ASPECT, borderRadius: 3, alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.iris300, backgroundColor: colors.white },
  label: { fontWeight: '800', color: colors.ink, marginTop: 8, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { marginTop: 14, backgroundColor: colors.iris50, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink, ...noWebOutline },
  hint: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 6 },
  choice: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  choiceName: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  choiceDetail: { color: colors.muted, fontSize: 13, marginTop: 1 },
  preview: { alignItems: 'center', paddingTop: 12, paddingBottom: 16 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: 276, marginTop: 14 },
  ring: { width: 46, height: 44, alignItems: 'center', justifyContent: 'center' },
  ringOn: { transform: [{ scale: 1.1 }] },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(30,20,51,0.18)', alignItems: 'center', justifyContent: 'center' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, marginTop: 6 },
  save: { minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.iris700, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  problem: { color: '#B3261E', fontWeight: '600', textAlign: 'center', marginTop: 6 },
  saveText: { color: colors.white, fontWeight: '800', fontSize: 16 },
});
