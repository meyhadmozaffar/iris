import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PHOTO_UPLOADS } from '../config';
import { CITY_EMOJI } from '../data/cities';
import { Post, User } from '../data/types';
import { canAuto, cleanFavorites, Favorite, FAVORITE_KINDS, FavoriteKind, GENRES, isWork, MAX_FAVORITES, plain, POSTER_COLORS, PosterColor, sameFavorite, searchChoices, withFavorite } from '../favorites';
import { haptics } from '../feedback';
import { isArtist, resolveFavorite, suggestFavorite, Suggestion, suggestionKey, Tops, topsOf, Visit } from '../lately';
import { loadRecord, saveRecord } from '../storage';
import { artworkById, exhibitionById, postVenueName, postWork, useStore, venueById } from '../store';
import { colors, fonts, noWebOutline, radius } from '../theme';
import { cityStampFor } from './CityStamp';
import { FavoritePoster, kindOf, labelOf, POSTER_ASPECT, posterColor } from './FavoritePoster';
import { Sheet } from './Sheet';
import { useToast } from './Toast';
import { Chip } from './ui';

/** Things to choose from: what's on the person's own visits first, then what Iris knows. */
function choicesFor(kind: FavoriteKind, posts: Post[]): Favorite[] {
  const list: Favorite[] = [];
  const add = (name: string, by?: string) => name.trim() && list.push({ kind, name: name.trim(), ...(by?.trim() && { by: by.trim() }) });
  const works = [
    ...posts.flatMap((p) => (p.photos?.length ? p.photos.map((x) => ({ title: x.artworkTitle, artist: x.artistName })) : artworkById[p.artworkId]?.standIn ? [] : [postWork(p)])),
    ...Object.values(artworkById).filter((a) => !a.standIn),
  ];
  if (isWork(kind)) works.filter((w) => !/^untitled$/i.test(w.title.trim())).forEach((w) => add(w.title, isArtist(w.artist) ? w.artist : undefined));
  if (kind === 'artist') [...works, ...Object.values(artworkById)].filter((w) => isArtist(w.artist)).forEach((w) => add(w.artist));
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
const captionOf = (favorite: Favorite) => labelOf(favorite).replace(/^Favorite (.)/, (_, c: string) => c.toUpperCase());

/** Four small posters under the profile photo. The owner taps one to fill or change it; visitors see only the filled ones. */
export function Favorites({ user, isMe, posts, visits }: { user: User; isMe: boolean; posts: Post[]; visits: Visit[] }) {
  const [editing, setEditing] = useState<number>();
  const tops = useMemo(() => topsOf(visits), [visits]);
  const favorites = useMemo(() => cleanFavorites(user.favorites).map((f) => resolveFavorite(f, tops)), [user.favorites, tops]);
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
              accessibilityLabel={`${labelOf(favorite)}: ${favorite.name}${favorite.by ? ` by ${favorite.by}` : ''}`}
              accessibilityHint={isMe ? 'Change or remove it' : undefined}
            >
              <FavoritePoster favorite={favorite} posts={posts} matted={i % 2 === 1} compact />
              <Text style={styles.kind} numberOfLines={3}>
                {favorite.auto && <Ionicons name="sync" size={11} color={colors.iris700} />}
                {favorite.auto ? ' ' : ''}
                {captionOf(favorite)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {isMe && <SuggestionCard userId={user.id} favorites={favorites} visits={visits} />}
      {editing !== undefined && <FavoriteSheet index={Math.min(editing, favorites.length)} favorites={favorites} posts={posts} tops={tops} onClose={() => setEditing(undefined)} />}
    </View>
  );
}

/** Pick a category, then what it is, then see the poster and add a photo if you like. */
function FavoriteSheet({ index, favorites, posts, tops, onClose }: { index: number; favorites: Favorite[]; posts: Post[]; tops: Tops; onClose: () => void }) {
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

  /** Auto shows the current leader and drops their photo, which belonged to one fixed pick. */
  const setAuto = (auto: boolean) => {
    haptics.tap();
    setDraft((d) => d && (auto ? resolveFavorite({ ...d, auto: true, photo: undefined }, tops) : { ...d, auto: undefined }));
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
          {canAuto(draft.kind) && (
            <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 16 }} accessibilityRole="radiogroup" accessibilityLabel="Pinned or auto">
              <Mode icon="lock-closed-outline" title="Pinned" detail={`Stays on ${draft.name} until you change it`} on={!draft.auto} onPress={() => setAuto(false)} />
              <Mode icon="sync" title="Auto" detail={AUTO_DETAIL[draft.kind]} on={!!draft.auto} onPress={() => setAuto(true)} />
            </View>
          )}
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
          {PHOTO_UPLOADS && !draft.auto && <Action icon="image-outline" label={draft.photo ? 'Change photo' : 'Add your own photo'} onPress={pickPhoto} />}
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

const AUTO_DETAIL = {
  artist: 'Follows the artist you log most',
  genre: 'Follows the genre you log most',
  place: 'Follows the museum or gallery you visit most',
  city: 'Follows the city you visit most',
};

function Mode({ icon, title, detail, on, onPress }: { icon: 'lock-closed-outline' | 'sync'; title: string; detail: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.mode, on && styles.modeOn]} accessibilityRole="radio" aria-checked={on} accessibilityLabel={`${title}. ${detail}`}>
      <Ionicons name={icon} size={20} color={colors.iris700} />
      <View style={{ flex: 1 }}>
        <Text style={styles.choiceName}>{title}</Text>
        <Text style={styles.choiceDetail}>{detail}</Text>
      </View>
      <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.iris700 : colors.iris300} />
    </Pressable>
  );
}

const asking = ({ kind, name, count }: Suggestion) =>
  ({
    artist: [`You’ve logged ${count} works by ${name}.`, 'Make this your favorite artist?'],
    genre: [`You’ve logged ${count} works of ${name}.`, 'Make it your favorite genre?'],
    place: [`You’ve been to ${name} ${count} times.`, 'Make it your favorite museum or gallery?'],
    city: [`You’ve logged ${count} visits in ${name}.`, 'Make it your favorite city?'],
  })[kind];

/** One suggestion at a time, only for the owner. "No thanks" is remembered on this device. */
function SuggestionCard({ userId, favorites, visits }: { userId: string; favorites: Favorite[]; visits: Visit[] }) {
  const { setFavorites } = useStore();
  const toast = useToast();
  /** Undefined until the earlier answers have loaded, so nothing they turned down flashes up. */
  const [declined, setDeclined] = useState<string[]>();
  // After an answer, the next one waits for another visit to the profile.
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    let open = true;
    loadRecord('declinedFavorites')
      .then((saved) => open && setDeclined(Array.isArray(saved) ? saved.filter((x) => typeof x === 'string') : []))
      .catch(() => open && setDeclined([]));
    return () => {
      open = false;
    };
  }, []);

  const mine = useMemo(() => (declined ?? []).filter((d) => d.startsWith(`${userId}|`)).map((d) => d.slice(userId.length + 1)), [declined, userId]);
  const suggestion = useMemo(() => suggestFavorite(favorites, visits, mine, MAX_FAVORITES), [favorites, visits, mine]);
  if (!declined || answered || !suggestion) return null;
  const { kind, name, index, replaces } = suggestion;
  const [fact, question] = asking(suggestion);

  const accept = async () => {
    setAnswered(true);
    const undo = () => setFavorites(favorites).catch(() => toast({ message: 'Couldn’t undo that. Try again.', icon: 'alert-circle-outline' }));
    try {
      await setFavorites(withFavorite(favorites, index, { kind, name, ...(replaces?.color && { color: replaces.color }) }));
      haptics.success();
      toast({ message: `Saved: ${name}`, icon: 'star', actionLabel: 'Undo', onAction: undo });
    } catch {
      setAnswered(false);
      toast({ message: 'Couldn’t save your favorites. Try again.', icon: 'alert-circle-outline' });
    }
  };
  const decline = () => {
    haptics.tap();
    setAnswered(true);
    const next = [...declined, `${userId}|${suggestionKey(suggestion)}`];
    setDeclined(next);
    saveRecord('declinedFavorites', next).catch(() => {});
  };

  return (
    <View style={styles.suggestion}>
      <Ionicons name="sparkles-outline" size={20} color={colors.iris700} />
      <View style={{ flex: 1 }}>
        <Text style={styles.suggestionText}>
          {fact} <Text style={{ fontWeight: '700' }}>{question}</Text>
          {replaces ? ` It would replace ${replaces.name}.` : ''}
        </Text>
        <View style={styles.answers}>
          <Pressable onPress={accept} style={styles.yes} accessibilityRole="button">
            <Text style={styles.yesText}>{replaces ? 'Yes, swap it' : 'Yes, add it'}</Text>
          </Pressable>
          <Pressable onPress={decline} style={styles.no} accessibilityRole="button">
            <Text style={styles.noText}>No thanks</Text>
          </Pressable>
        </View>
      </View>
    </View>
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
  grid: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, maxWidth: 600 },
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
  mode: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 },
  modeOn: { borderColor: colors.iris700, backgroundColor: colors.iris50 },
  suggestion: { flexDirection: 'row', gap: 10, marginTop: 14, maxWidth: 600, padding: 12, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.white },
  suggestionText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  answers: { flexDirection: 'row', gap: 6, marginTop: 8 },
  yes: { minHeight: 40, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.iris700, justifyContent: 'center' },
  yesText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  no: { minHeight: 40, paddingHorizontal: 14, justifyContent: 'center' },
  noText: { color: colors.iris700, fontWeight: '700', fontSize: 14 },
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
