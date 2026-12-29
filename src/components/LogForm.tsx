import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { venues } from '../data/seed';
import { Post } from '../data/types';
import { PHOTO_UPLOADS } from '../config';
import { haptics } from '../feedback';
import { suggestArtwork } from '../identify';
import { useLogDraft } from '../hooks/useLogDraft';
import { useUndoableText } from '../hooks/useUndoableText';
import { artworkById, exhibitionById, startOfDay, timeAgo, userById, useStore, venueById } from '../store';
import { colors, fonts, noWebOutline, radius } from '../theme';
import { ArtImage } from './ArtImage';
import { CompanionPicker } from './CompanionPicker';
import { PhotoEntry, PhotosField } from './PhotoField';
import { ShowPicker } from './ShowPicker';
import { useToast } from './Toast';
import { Chip, Segmented } from './ui';
import { VisitDateField } from './VisitDateField';

const SUGGESTED_TAGS = ['Sad boi art', 'Moody landscapes', 'Sunshine', 'Anti-Establishment', 'LGBTQ+ artists', 'Black artists', 'Must see'];
export const REVIEW_LIMIT = 280;

/**
 * Logging a visit ("I saw it") or saving a show ("Want to see"), or editing one of your own
 * posts when `editing` is set. Want to see is just the show, its photo, and tags; a visit adds
 * show title, location, photos, date, a heart, a review with undo / redo, and companions.
 */
/** "2026-12-24" → that day at local midnight. */
const fromDayKey = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const validDay = (day?: string) => !!day && /^\d{4}-\d{2}-\d{2}$/.test(day);

export function LogForm({ editing, initialExhibitionId, initialVisitedOn, initialWith }: { editing?: Post; initialExhibitionId?: string; initialVisitedOn?: string; initialWith?: string }) {
  const insets = useSafeAreaInsets();
  const { posts, me, wantToSee, addPost, updatePost, removePost, setWant } = useStore();
  const toast = useToast();

  const [exhibitionId, setExhibitionId] = useState<string | undefined>(editing?.exhibitionId ?? initialExhibitionId);
  const [artworkId, setArtworkId] = useState<string | undefined>(editing?.artworkId);
  const [status, setStatus] = useState<'seen' | 'want'>(editing?.status ?? 'seen');
  const [loved, setLoved] = useState(editing ? editing.verdict === 'loved' : false);
  const review = useUndoableText(editing?.status === 'seen' ? editing.caption : '');
  const [tags, setTags] = useState<string[]>(editing?.tags ?? []);
  const [photos, setPhotos] = useState<PhotoEntry[]>(() => (editing?.photos ?? []).map((p, i) => ({ ...p, key: `e${i}`, suggested: false })));
  const [showTitle, setShowTitle] = useState(editing?.showTitle ?? '');
  const [venueName, setVenueName] = useState(editing?.venueName ?? '');
  // undefined = follow the chosen artwork; a string = what the user typed.
  const [artworkTitle, setArtworkTitle] = useState<string | undefined>(editing?.artworkTitle);
  const [artistName, setArtistName] = useState<string | undefined>(editing?.artistName);
  // Coming from a plan's "Log your visit": the show, the day and who went are filled in.
  const fromPlan = !editing && validDay(initialVisitedOn);
  const planWith = (initialWith ?? '').split(',').filter((id) => id && userById[id] && id !== me);
  const [visitedAt, setVisitedAt] = useState(() => (fromPlan ? fromDayKey(initialVisitedOn!) : startOfDay(new Date(editing?.visitedAt ?? editing?.createdAt ?? Date.now()))));
  const [withUserIds, setWithUserIds] = useState<string[]>(editing?.withUserIds ?? (fromPlan ? planWith : []));

  // Picking a show fills in its title and venue. Anything typed over them stays when the show changes.
  const autoFilled = useRef({ title: '', venue: '' });
  useEffect(() => {
    const e = exhibitionId ? exhibitionById[exhibitionId] : undefined;
    const title = e?.title ?? '';
    const venue = e ? (venueById[e.venueId]?.name ?? '') : '';
    // Compare with what the previous show filled in. (The updaters run later, after the ref changes.)
    const before = autoFilled.current;
    setShowTitle((t) => (!t.trim() || t === before.title ? title : t));
    setVenueName((v) => (!v.trim() || v === before.venue ? venue : v));
    autoFilled.current = { title, venue };
  }, [exhibitionId]);

  // Museums and galleries matching what's typed; hidden once the text is exactly a venue's name.
  const venueQuery = venueName.trim().toLowerCase();
  const venueMatches =
    venueQuery && !venues.some((v) => v.name.toLowerCase() === venueQuery)
      ? venues.filter((v) => v.name.toLowerCase().includes(venueQuery) || v.city.toLowerCase().includes(venueQuery)).slice(0, 5)
      : [];

  // Drafts are for new visits only; editing an existing post doesn't touch them.
  const [draftNotice, setDraftNotice] = useState<string | undefined>();

  const draft = useLogDraft(!editing, (d) => {
    // A draft for another show doesn't replace a visit started from a plan.
    if (fromPlan && d.exhibitionId !== initialExhibitionId) return;
    // A draft can outlive the show it points at (e.g. a user-added show that wasn't saved), so check it still exists.
    const showStillListed = !!d.exhibitionId && !!exhibitionById[d.exhibitionId];
    setStatus(d.status);
    setExhibitionId(showStillListed ? d.exhibitionId : undefined);
    setArtworkId(showStillListed ? d.artworkId : undefined);
    setLoved(d.loved);
    review.reset(d.review);
    setTags(d.tags);
    setVisitedAt(startOfDay(new Date(d.visitedAt)));
    setWithUserIds(d.withUserIds);
    setPhotos(d.photos ?? []);
    setShowTitle(d.showTitle ?? '');
    setVenueName(d.venueName ?? '');
    setArtworkTitle(d.artworkTitle);
    setArtistName(d.artistName);
    setDraftNotice(d.savedAt);
  });

  useEffect(() => {
    draft.save({ status, exhibitionId, artworkId, loved, review: review.value, tags, visitedAt: visitedAt.toISOString(), withUserIds, photos, showTitle, venueName, artworkTitle, artistName });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, exhibitionId, artworkId, loved, review.value, tags, visitedAt, withUserIds, photos, showTitle, venueName, artworkTitle, artistName]);

  const initialKey = [initialExhibitionId, initialVisitedOn, initialWith].join('|');
  const [lastInitial, setLastInitial] = useState(initialKey);
  if (initialKey !== lastInitial) {
    setLastInitial(initialKey);
    if (initialExhibitionId && !editing) setExhibitionId(initialExhibitionId);
    if (fromPlan) {
      setStatus('seen');
      setVisitedAt(fromDayKey(initialVisitedOn!));
      setWithUserIds(planWith);
    }
  }

  const exhibition = exhibitionId ? exhibitionById[exhibitionId] : undefined;
  const chosenArtwork = artworkId ?? exhibition?.artworkIds[0];

  // Duplicate checks: a second "seen" log is allowed (repeat visits count) but called out;
  // re-saving something already on the Want to see list would do nothing, so it's blocked.
  const earlierVisit = exhibition ? posts.find((p) => p.userId === me && p.exhibitionId === exhibition.id && p.status === 'seen' && p.id !== editing?.id) : undefined;
  const alreadyWanted = !!exhibition && status === 'want' && wantToSee.has(exhibition.id) && editing?.status !== 'want';

  const blockedReason = !exhibition ? 'Pick a show above to continue.' : alreadyWanted ? 'This show is already on your Want to see list.' : undefined;

  const reset = () => {
    setExhibitionId(undefined);
    setArtworkId(undefined);
    review.reset();
    setTags([]);
    setStatus('seen');
    setLoved(false);
    setPhotos([]);
    setShowTitle('');
    setVenueName('');
    setArtworkTitle(undefined);
    setArtistName(undefined);
    setVisitedAt(startOfDay(new Date()));
    setWithUserIds([]);
    setDraftNotice(undefined);
    draft.clear();
  };

  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const submit = async () => {
    if (submitting.current) return;
    if (!exhibition || !chosenArtwork || blockedReason) {
      haptics.warning();
      return;
    }
    const seen = status === 'seen';
    const input = {
      exhibitionId: exhibition.id,
      artworkId: chosenArtwork,
      status,
      verdict: seen && loved ? ('loved' as const) : undefined,
      caption: seen ? review.value.trim() || `Saw ${exhibition.title}.` : `Want to see ${exhibition.title}.`,
      tags: [...new Set([...tags, ...exhibition.tags.slice(0, 1)])],
      photos: seen && photos.length ? photos.map(({ photo, artworkTitle: t, artistName: a }) => ({ photo, artworkTitle: t.trim(), artistName: a.trim() })) : undefined,
      visitedAt: seen ? visitedAt.toISOString() : undefined,
      withUserIds: seen && withUserIds.length ? withUserIds : undefined,
      // Blank, or the same as the listing, means use the listed title / venue.
      showTitle: seen && showTitle.trim() && showTitle.trim() !== exhibition.title ? showTitle.trim() : undefined,
      venueName: seen && venueName.trim() && venueName.trim() !== venueById[exhibition.venueId].name ? venueName.trim() : undefined,
      // Only keep names that differ from the catalog's, so catalog fixes still flow through.
      artworkTitle: seen && artworkTitle?.trim() && artworkTitle.trim() !== artworkById[chosenArtwork].title ? artworkTitle.trim() : undefined,
      artistName: seen && artistName?.trim() && artistName.trim() !== artworkById[chosenArtwork].artist ? artistName.trim() : undefined,
    };
    const wasWanted = wantToSee.has(exhibition.id);
    Keyboard.dismiss();
    submitting.current = true;
    setSaving(true);
    let id: string;
    try {
      if (editing) {
        await updatePost(editing.id, input);
        id = editing.id;
      } else {
        await draft.flush();
        id = await addPost(input);
      }
    } catch {
      haptics.warning();
      toast({ message: 'Couldn’t save your visit. Your changes are still here. Check your connection and try again.' });
      return;
    } finally {
      submitting.current = false;
      setSaving(false);
    }
    haptics.success();
    if (editing) {
      toast({ message: 'Changes saved', actionLabel: 'Undo', onAction: () => {
        updatePost(editing.id, editing).catch(() => toast({ message: 'Couldn’t undo your changes.' }));
      } });
      if (router.canGoBack()) router.back();
      else router.replace(`/post/${editing.id}`);
      return;
    }

    const hung = input.photos && input.photos.length > 1 ? `${input.photos.length} photos` : input.photos?.[0]?.artworkTitle || input.artworkTitle || artworkById[chosenArtwork].title;
    toast({
      message: seen ? `Hung ${hung} on your wall` : `Saved ${exhibition.title} to Want to see`,
      icon: seen ? 'images' : 'bookmark',
      actionLabel: 'Undo',
      onAction: () => {
        removePost(id);
        if (!seen && !wasWanted) setWant(exhibition.id, false);
      },
    });
    reset();
    router.navigate('/profile');
  };

  const submitLabel = editing ? 'Save changes' : status === 'want' ? 'Save to Want to see' : earlierVisit ? 'Log another visit' : 'Hang it on my wall';

  return (
    <ScrollView pointerEvents={saving ? 'none' : 'auto'} style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ paddingTop: editing ? 16 : insets.top + 12, paddingHorizontal: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      {!editing && <Text style={styles.h1}>Log a visit</Text>}
      {draftNotice && (
        <View style={styles.draft}>
          <Ionicons name="document-text-outline" size={18} color={colors.iris700} />
          <Text style={styles.draftText}>Picked up your draft from {timeAgo(draftNotice)} ago.</Text>
          <Pressable onPress={reset} hitSlop={10} accessibilityRole="button" accessibilityLabel="Discard draft">
            <Text style={styles.draftLink}>Discard</Text>
          </Pressable>
        </View>
      )}
      <Segmented
        value={status}
        onChange={setStatus}
        options={[
          { key: 'seen', icon: 'checkmark', label: 'I saw it' },
          { key: 'want', icon: 'bookmark-outline', label: 'Want to see' },
        ]}
      />

      <Text style={styles.label}>Which show?</Text>
      <ShowPicker
        value={exhibitionId}
        onChange={(id) => {
          setExhibitionId(id);
          setPhotos(current => {
            const named = current.filter(p => !p.suggested).map(p => p.artworkTitle);
            return current.map(p => {
              if (!p.suggested) return p;
              const names = suggestArtwork(id, named);
              if (names.artworkTitle) named.push(names.artworkTitle);
              return { ...p, ...names };
            });
          });
          setArtworkId(undefined);
          setArtworkTitle(undefined);
          setArtistName(undefined);
        }}
        photoNote={status === 'want' ? 'This photo is saved with it automatically.' : undefined}
      />

      {earlierVisit && status === 'seen' && (
        <View style={styles.notice}>
          <Ionicons name="information-circle" size={18} color={colors.iris700} />
          <Text style={styles.noticeText}>
            You already logged this show {timeAgo(earlierVisit.createdAt)} ago. Logging again counts as another visit.{' '}
            <Text style={styles.noticeLink} onPress={() => router.push(`/post/${earlierVisit.id}`)}>
              View that post
            </Text>
          </Text>
        </View>
      )}

      {status === 'seen' && exhibition && exhibition.artworkIds.length > 1 && photos.length === 0 && (
        <>
          <Text style={styles.label}>Favorite work</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {exhibition.artworkIds.map((aid) => (
              <Pressable
                key={aid}
                onPress={() => (setArtworkId(aid), setArtworkTitle(undefined), setArtistName(undefined))}
                accessibilityLabel={artworkById[aid].title}
                accessibilityState={{ selected: chosenArtwork === aid }}
              >
                <ArtImage artwork={artworkById[aid]} style={[styles.workThumb, chosenArtwork === aid && { borderColor: colors.beard, borderWidth: 3 }]} />
              </Pressable>
            ))}
          </View>
        </>
      )}

      {status === 'seen' && (
        <>
          <Text style={styles.label}>Show title</Text>
          <TextInput
            value={showTitle}
            onChangeText={setShowTitle}
            placeholder={exhibition?.title ?? 'e.g. Lee Krasner at The Met'}
            placeholderTextColor={colors.muted}
            maxLength={80}
            // Title style only once typed, so the example placeholder doesn't look filled in.
            style={[styles.textInput, !!showTitle && styles.titleInput]}
            accessibilityLabel="Show title"
          />

          <Text style={styles.label}>Location</Text>
          <View style={[styles.iconInput, venueMatches.length > 0 && styles.iconInputOpen]}>
            <Ionicons name="location-outline" size={18} color={colors.iris500} />
            <TextInput
              value={venueName}
              onChangeText={setVenueName}
              placeholder={exhibition ? venueById[exhibition.venueId].name : 'e.g. The Met'}
              placeholderTextColor={colors.muted}
              maxLength={80}
              style={styles.iconInputText}
              accessibilityLabel="Location"
              autoCorrect={false}
            />
            {!!venueName && (
              <Pressable onPress={() => setVenueName('')} hitSlop={10} accessibilityLabel="Clear location">
                <Ionicons name="close-circle" size={18} color={colors.iris300} />
              </Pressable>
            )}
          </View>
          {venueMatches.length > 0 && (
            <View style={styles.dropdown} accessibilityRole="list">
              {venueMatches.map((v) => (
                <Pressable
                  key={v.id}
                  onPress={() => {
                    setVenueName(v.name);
                    haptics.tap();
                  }}
                  style={({ pressed }) => [styles.dropdownRow, pressed && { backgroundColor: colors.iris50 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${v.name}, ${v.city}`}
                >
                  <Ionicons name={v.kind === 'museum' ? 'business-outline' : 'color-palette-outline'} size={18} color={colors.iris600} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.dropdownName} numberOfLines={1}>
                      {v.name}
                    </Text>
                    <Text style={styles.dropdownMeta} numberOfLines={1}>
                      {v.kind === 'museum' ? 'Museum' : 'Gallery'} · {v.city}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          {/* Photo uploads need the paid Firebase plan; without them the post uses the show's image. */}
          {PHOTO_UPLOADS && (
            <>
              <Text style={styles.label}>{photos.length > 1 ? `Your photos (${photos.length})` : 'Your photos'}</Text>
              <PhotosField artwork={chosenArtwork ? artworkById[chosenArtwork] : undefined} exhibitionId={exhibitionId} value={photos} onChange={setPhotos} />
            </>
          )}
          {!PHOTO_UPLOADS && <Text style={styles.label}>The artwork</Text>}

          {/* With no photos of their own, the post uses the collection image and these names. */}
          {photos.length === 0 && (
            <View style={styles.workFields}>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Artwork name</Text>
                <TextInput
                  value={artworkTitle ?? (chosenArtwork ? artworkById[chosenArtwork].title : '')}
                  onChangeText={setArtworkTitle}
                  placeholder="e.g. Composition VII"
                  placeholderTextColor={colors.muted}
                  style={styles.textInput}
                  accessibilityLabel="Artwork name"
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Artist</Text>
                <TextInput
                  value={artistName ?? (chosenArtwork ? artworkById[chosenArtwork].artist : '')}
                  onChangeText={setArtistName}
                  placeholder="e.g. Wassily Kandinsky"
                  placeholderTextColor={colors.muted}
                  style={styles.textInput}
                  accessibilityLabel="Artist"
                />
              </View>
            </View>
          )}

          <Text style={styles.label}>When did you go?</Text>
          <VisitDateField value={visitedAt} onChange={setVisitedAt} exhibition={exhibition} />

          <View style={styles.heartRow}>
            <Pressable
              onPress={() => {
                setLoved((v) => !v);
                haptics.tap();
              }}
              style={[styles.heart, loved && styles.heartOn]}
              hitSlop={6}
              accessibilityRole="switch"
              accessibilityState={{ checked: loved }}
              accessibilityLabel="Loved it"
            >
              <Ionicons name={loved ? 'heart' : 'heart-outline'} size={24} color={loved ? colors.white : colors.iris600} />
            </Pressable>
            <Text style={[styles.heartText, loved && { color: colors.iris800 }]}>{loved ? 'Loved it' : 'Loved it?'}</Text>
          </View>

          <Text style={styles.label}>Review</Text>
          <View style={styles.reviewBox}>
            <TextInput
              value={review.value}
              onChangeText={review.set}
              placeholder="What stayed with you?"
              placeholderTextColor={colors.muted}
              multiline
              maxLength={REVIEW_LIMIT}
              style={styles.reviewInput}
              accessibilityLabel="Review"
            />
            <View style={styles.reviewBar}>
              <Text style={[styles.counter, review.value.length > REVIEW_LIMIT - 20 && { color: colors.goldInk }]}>
                {review.value.length}/{REVIEW_LIMIT}
              </Text>
              <Pressable onPress={review.undo} disabled={!review.canUndo} hitSlop={8} style={styles.historyBtn} accessibilityRole="button" accessibilityLabel="Undo" accessibilityState={{ disabled: !review.canUndo }}>
                <Ionicons name="arrow-undo" size={18} color={review.canUndo ? colors.iris700 : colors.iris200} />
              </Pressable>
              <Pressable onPress={review.redo} disabled={!review.canRedo} hitSlop={8} style={styles.historyBtn} accessibilityRole="button" accessibilityLabel="Redo" accessibilityState={{ disabled: !review.canRedo }}>
                <Ionicons name="arrow-redo" size={18} color={review.canRedo ? colors.iris700 : colors.iris200} />
              </Pressable>
            </View>
          </View>

          <Text style={styles.label}>Who went with you?</Text>
          <CompanionPicker value={withUserIds} onChange={setWithUserIds} />
        </>
      )}

      <Text style={styles.label}>Tags & playlists</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SUGGESTED_TAGS.map((t) => (
          <Chip key={t} label={`#${t}`} active={tags.includes(t)} onPress={() => setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))} />
        ))}
      </View>

      <Pressable onPress={submit} disabled={saving} style={[styles.submit, !!blockedReason && styles.submitBlocked]} accessibilityRole="button" accessibilityState={{ disabled: saving || !!blockedReason }} accessibilityHint={blockedReason}>
        <Text style={styles.submitText}>{saving ? 'Saving…' : submitLabel}</Text>
      </Pressable>
      {blockedReason && <Text style={styles.hint}>{blockedReason}</Text>}
      {editing && (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace(`/post/${editing.id}`))} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.serif, fontSize: 30, fontWeight: '700', color: colors.iris900, marginBottom: 14 },
  draft: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, marginBottom: 14, borderRadius: radius.md, backgroundColor: colors.iris100 },
  draftText: { flex: 1, color: colors.iris900, fontSize: 13 },
  draftLink: { color: colors.iris700, fontWeight: '800', fontSize: 13 },
  label: { fontWeight: '800', color: colors.iris800, fontSize: 13, marginTop: 22, marginBottom: 10 },
  notice: { flexDirection: 'row', gap: 8, marginTop: 14, padding: 12, borderRadius: radius.md, backgroundColor: colors.iris100, borderWidth: 1, borderColor: colors.iris200 },
  noticeText: { flex: 1, color: colors.iris900, fontSize: 13, lineHeight: 19 },
  noticeLink: { color: colors.iris700, fontWeight: '800', textDecorationLine: 'underline' },
  workThumb: { width: 70, height: 70, borderRadius: 8, borderWidth: 3, borderColor: 'transparent' },
  heartRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20 },
  heart: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.iris300, backgroundColor: colors.white },
  heartOn: { backgroundColor: colors.iris700, borderColor: colors.iris700 },
  heartText: { fontWeight: '700', fontSize: 14, color: colors.muted },
  workFields: { gap: 10, marginTop: 14 },
  field: { gap: 4 },
  fieldLabel: { color: colors.iris800, fontWeight: '700', fontSize: 13 },
  textInput: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, color: colors.ink, ...noWebOutline },
  titleInput: { fontFamily: fonts.serif, fontSize: 17, fontWeight: '700' },
  iconInput: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 12 },
  iconInputOpen: { borderColor: colors.iris500, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  iconInputText: { flex: 1, minWidth: 0, paddingVertical: 11, fontSize: 15, color: colors.ink, ...noWebOutline },
  dropdown: { backgroundColor: colors.white, borderWidth: 1, borderTopWidth: 0, borderColor: colors.iris500, borderBottomLeftRadius: radius.md, borderBottomRightRadius: radius.md, overflow: 'hidden' },
  dropdownRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, minHeight: 48, borderTopWidth: 1, borderTopColor: colors.line },
  dropdownName: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  dropdownMeta: { color: colors.muted, fontSize: 12 },
  reviewBox: { backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  reviewInput: { minHeight: 100, padding: 12, paddingBottom: 4, color: colors.ink, fontSize: 15, textAlignVertical: 'top', ...noWebOutline },
  reviewBar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingBottom: 6 },
  counter: { flex: 1, color: colors.muted, fontSize: 12, paddingLeft: 4 },
  historyBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  submit: { marginTop: 28, backgroundColor: colors.iris700, paddingVertical: 16, borderRadius: radius.pill, alignItems: 'center', borderWidth: 2, borderColor: colors.beard },
  submitBlocked: { backgroundColor: colors.iris300, borderColor: colors.iris300 },
  submitText: { color: colors.white, fontWeight: '800', fontSize: 16 },
  hint: { color: colors.iris800, textAlign: 'center', marginTop: 10, fontSize: 13, fontWeight: '600' },
  cancel: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  cancelText: { color: colors.iris700, fontWeight: '700', fontSize: 15 },
});
