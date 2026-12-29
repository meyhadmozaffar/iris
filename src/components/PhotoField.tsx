import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import type { Dispatch, SetStateAction } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Artwork, PostPhoto } from '../data/types';
import { isLocalPhoto } from '../firebase/photos';
import { useArtworkNaming } from '../hooks/useArtworkNaming';
import { useNamingChoice } from '../hooks/useNamingChoice';
import { suggestArtwork } from '../identify';
import { CAN_NAME } from '../naming';
import { exhibitionById } from '../store';
import { colors, noWebOutline, radius } from '../theme';
import { ArtImage } from './ArtImage';
import { AskToName, NameSuggestion } from './NameSuggestion';
import { ScanArtwork } from './ScanArtwork';
import { ScanLabel } from './ScanLabel';
import { useToast } from './Toast';

export const MAX_PHOTOS = 10;

/** A photo being added in the form; `suggested` stays true until the user edits its names. */
export interface PhotoEntry extends PostPhoto {
  key: string;
  suggested: boolean;
}

const PLACEHOLDER: Artwork = { id: 'placeholder', title: 'Your photo', artist: '', year: '', aspect: 1, palette: ['#EEE8FB', '#D8CCF7', '#B9A6F0', '#9C84E6'] };

/**
 * The user's photos for a visit. Each gets an artwork name and artist, suggested from the show's
 * works and editable. With no photos, the collection image (passed as `artwork`) is used.
 */
/** Phones and tablets can take a photo; on the web that opens the camera through the browser. */
const CAN_TAKE_PHOTO = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);

export function PhotosField({ artwork, exhibitionId, value, onChange }: { artwork?: Artwork; exhibitionId?: string; value: PhotoEntry[]; onChange: Dispatch<SetStateAction<PhotoEntry[]>> }) {
  const toast = useToast();
  const exhibition = exhibitionId ? exhibitionById[exhibitionId] : undefined;
  const room = MAX_PHOTOS - value.length;
  const [choice, setChoice] = useNamingChoice();
  const naming = useArtworkNaming(exhibitionId);
  const looksUp = CAN_NAME && choice !== 'no';
  const unnamed = value.filter((e) => !e.artworkTitle && !e.artistName && isLocalPhoto(e.photo));

  const pick = async (source: 'camera' | 'library') => {
    if (room <= 0) {
      toast({ message: `You can add up to ${MAX_PHOTOS} photos per visit.`, icon: 'images-outline' });
      return;
    }
    try {
      // Only the camera needs a permission; the system photo picker doesn't. On the web the browser asks itself.
      if (source === 'camera' && Platform.OS !== 'web' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        toast({ message: 'Allow camera access in Settings to take a photo.', icon: 'lock-closed-outline' });
        return;
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: source === 'library', selectionLimit: room };
      const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync({
        ...options,
        // Request a format the iOS upload resizer can decode for mixed HEIC/JPEG selections.
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });
      if (result.canceled || !result.assets.length) return;

      const next = [...value];
      for (const a of result.assets.slice(0, room)) {
        const names = looksUp ? { artworkTitle: '', artistName: '' } : suggestArtwork(exhibitionId, next.map((e) => e.artworkTitle).filter(Boolean));
        next.push({ key: `${Date.now()}_${next.length}`, photo: { uri: a.uri, width: a.width || 1, height: a.height || 1 }, ...names, suggested: !looksUp });
      }
      onChange(next);
      if (looksUp && choice === 'yes') next.slice(value.length).forEach((e) => naming.look(e.key, e.photo));
      if (result.assets.length > room) toast({ message: `Added ${room}. A visit can have up to ${MAX_PHOTOS} photos.`, icon: 'images-outline' });
    } catch {
      toast({ message: 'Couldn’t open your photos. Try again.', icon: 'alert-circle-outline' });
    }
  };

  const update = (key: string, patch: Partial<PhotoEntry>) => onChange(current => current.map((e) => (e.key === key ? { ...e, ...patch, suggested: false } : e)));
  const remove = (key: string) => onChange(current => current.filter((e) => e.key !== key));

  const answer = (next: 'yes' | 'no') => {
    setChoice(next);
    if (next === 'yes') unnamed.forEach((e) => naming.look(e.key, e.photo));
    // Without it, names are filled in from the show's list, as they were before.
    else onChange((current) => current.reduce<PhotoEntry[]>((done, e) => [...done, e.artworkTitle || e.artistName ? e
      : { ...e, ...suggestArtwork(exhibitionId, done.map((d) => d.artworkTitle).filter(Boolean)), suggested: true }], []));
  };

  const buttons = (
    <View style={value.length ? styles.actionsRow : styles.actions}>
      {CAN_TAKE_PHOTO && (
        <Pressable style={styles.btn} onPress={() => pick('camera')} accessibilityRole="button">
          <Ionicons name="camera-outline" size={18} color={colors.iris700} />
          <Text style={styles.btnText}>Take photo</Text>
        </Pressable>
      )}
      <Pressable style={styles.btn} onPress={() => pick('library')} accessibilityRole="button">
        <Ionicons name="images-outline" size={18} color={colors.iris700} />
        <Text style={styles.btnText}>{value.length ? 'Add more' : 'Add from photos'}</Text>
      </Pressable>
    </View>
  );

  if (!value.length) {
    return (
      <View style={styles.empty}>
        <View style={styles.preview}>
          {artwork ? <ArtImage artwork={artwork} style={StyleSheet.absoluteFill} /> : <Ionicons name="image-outline" size={28} color={colors.iris300} />}
          <View style={styles.tag}>
            <Text style={styles.tagText}>Collection image</Text>
          </View>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          {buttons}
        </View>
      </View>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      {CAN_NAME && choice === undefined && unnamed.length > 0 && <AskToName onAnswer={answer} />}
      {value.map((e, i) => (
        <View key={e.key} style={styles.card}>
          <View style={styles.thumb}>
            <ArtImage artwork={artwork ?? PLACEHOLDER} photo={e.photo} style={StyleSheet.absoluteFill} />
            {i === 0 && (
              <View style={styles.tag}>
                <Text style={styles.tagText}>Cover</Text>
              </View>
            )}
          </View>
          <View style={styles.fields}>
            <TextInput
              value={e.artworkTitle}
              onChangeText={(t) => update(e.key, { artworkTitle: t })}
              placeholder="Artwork name"
              placeholderTextColor={colors.muted}
              style={[styles.input, styles.inputTitle]}
              accessibilityLabel={`Artwork name for photo ${i + 1}`}
            />
            <TextInput
              value={e.artistName}
              onChangeText={(t) => update(e.key, { artistName: t })}
              placeholder="Artist"
              placeholderTextColor={colors.muted}
              style={styles.input}
              accessibilityLabel={`Artist for photo ${i + 1}`}
            />
            {e.suggested && (e.artworkTitle || e.artistName) ? (
              <View style={styles.suggested}>
                <Ionicons name="sparkles" size={12} color={colors.iris600} />
                <Text style={styles.suggestedText}>Suggested from the show. Edit if it’s wrong.</Text>
              </View>
            ) : null}
            {looksUp && choice === 'yes' && isLocalPhoto(e.photo) && (
              <NameSuggestion
                index={i}
                status={naming.status[e.key]}
                named={!!e.artworkTitle || !!e.artistName}
                onLook={() => naming.look(e.key, e.photo)}
                onUse={({ artworkTitle, artistName }) => {
                  update(e.key, { ...(artworkTitle && { artworkTitle }), ...(artistName && { artistName }) });
                  naming.finish(e.key);
                }}
                onDismiss={() => naming.finish(e.key)}
              />
            )}
            {choice !== 'yes' && <ScanArtwork key={'scan-' + exhibitionId} exhibition={exhibition} photo={e.photo} index={i} onApply={names => update(e.key, names)} />}
            <ScanLabel key={'label-' + exhibitionId} exhibition={exhibition} photo={e.photo} index={i} onApply={({ artworkTitle, artistName }) => update(e.key, {
              ...(artworkTitle && { artworkTitle }),
              ...(artistName && { artistName }),
            })} />
          </View>
          <Pressable onPress={() => remove(e.key)} hitSlop={10} style={styles.remove} accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`}>
            <Ionicons name="close" size={18} color={colors.muted} />
          </Pressable>
        </View>
      ))}
      {room > 0 && buttons}
      <Text style={styles.hint}>
        {value.length} of {MAX_PHOTOS} photos · the first is the cover
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  preview: { width: 96, height: 120, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.iris100, alignItems: 'center', justifyContent: 'center' },
  tag: { position: 'absolute', left: 4, right: 4, bottom: 4, backgroundColor: 'rgba(30,16,54,0.7)', borderRadius: 6, paddingVertical: 2 },
  tagText: { color: colors.white, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  actions: { gap: 8 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  btnText: { color: colors.iris700, fontWeight: '700', fontSize: 13 },
  hint: { color: colors.muted, fontSize: 12 },
  card: { flexDirection: 'row', gap: 10, padding: 8, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  thumb: { width: 76, height: 96, borderRadius: 8, overflow: 'hidden' },
  fields: { flex: 1, minWidth: 0, gap: 6 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 7, fontSize: 14, color: colors.ink, backgroundColor: colors.iris50, ...noWebOutline },
  inputTitle: { fontWeight: '700' },
  suggested: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  suggestedText: { color: colors.iris600, fontSize: 11, fontWeight: '600', flex: 1 },
  remove: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
});
