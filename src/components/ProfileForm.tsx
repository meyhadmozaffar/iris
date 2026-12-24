import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { PHOTO_UPLOADS } from '../config';
import { avatarImageFor } from '../data/reactions';
import { User, UserPhoto } from '../data/types';
import { usePhotoUri } from '../firebase/photos';
import { haptics } from '../feedback';
import { avatarColorFor, HANDLE_PATTERN, normalizeHandle, useStore } from '../store';
import { colors, noWebOutline, radius } from '../theme';
import { ArtEmojiPicker } from './ArtEmoji';
import { useToast } from './Toast';
import { AvatarArt } from './ui';

const BIO_LIMIT = 160;

type HandleState = 'idle' | 'checking' | 'ok' | 'taken' | 'invalid';

/** A handle suggestion from the name: "Maya Chen" → "maya.chen". */
const handleFromName = (name: string) =>
  normalizeHandle(name.trim().replace(/\s+/g, '.'))
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 20);

/** Name, @handle, photo and bio. Used to create a profile after signing up, and to edit it later. */
export function ProfileForm({ existing, submitLabel, onSaved, onBack }: { existing?: User; submitLabel: string; onSaved: () => void; onBack?: () => Promise<void> }) {
  const { me, saveProfile, handleAvailable } = useStore();
  const toast = useToast();
  const [name, setName] = useState(existing?.name ?? '');
  const [typedHandle, setHandle] = useState(existing?.handle);
  // Until you type one, the handle follows your name.
  const handle = typedHandle ?? handleFromName(name);
  const [bio, setBio] = useState(existing?.bio ?? '');
  const [photo, setPhoto] = useState<UserPhoto | undefined>(existing?.photo ?? undefined);
  const [avatarArt, setAvatarArt] = useState<string | undefined>(existing?.avatarArt ?? undefined);
  const [picking, setPicking] = useState(false);
  const art = photo ? undefined : avatarImageFor(avatarArt);
  const photoUri = usePhotoUri(photo?.uri);
  const [checked, setChecked] = useState<{ handle: string; state: HandleState }>();
  const [saving, setSaving] = useState(false);

  const h = normalizeHandle(handle);

  const handleState: HandleState = !h ? 'idle' : !HANDLE_PATTERN.test(h) ? 'invalid'
    : h === existing?.handle ? 'ok' : checked?.handle === h ? checked.state : 'checking';

  // Only display a lookup result for the handle it belongs to.
  useEffect(() => {
    if (!HANDLE_PATTERN.test(h) || h === existing?.handle) return;
    let live = true;
    const t = setTimeout(() => {
      handleAvailable(h)
        .then((ok) => live && setChecked({ handle: h, state: ok ? 'ok' : 'taken' }))
        .catch(() => live && setChecked({ handle: h, state: 'idle' }));
    }, 400);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [h, existing?.handle, handleAvailable]);

  const pickPhoto = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [1, 1] });
      if (r.canceled || !r.assets[0]) return;
      const a = r.assets[0];
      setPhoto({ uri: a.uri, width: a.width || 400, height: a.height || 400 });
      setAvatarArt(undefined);
    } catch {
      toast({ message: 'Couldn’t open your photos. Try again.', icon: 'alert-circle-outline' });
    }
  };

  const problem = !name.trim() ? 'Add your name.' : handleState === 'invalid' ? 'Handles are 3–20 characters: letters, numbers, dots and underscores.' : handleState === 'taken' ? `@${h} is taken. Try another.` : handleState === 'checking' ? 'Checking your handle…' : '';
  const canSave = !problem && !!h && !saving;

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await saveProfile({ name, handle: h, bio, photo, avatarArt });
      haptics.success();
      onSaved();
    } catch (e) {
      const taken = e instanceof Error && e.message === 'handle-taken';
      if (taken) setChecked({ handle: h, state: 'taken' });
      toast({ message: taken ? `@${h} was just taken. Try another.` : 'Couldn’t save your profile. Check your connection and try again.', icon: 'alert-circle-outline' });
    } finally {
      setSaving(false);
    }
  };

  const initials = (name.trim() || '?')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    // iOS scrolls the box being typed in above the keyboard.
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {onBack && (
          <Pressable accessibilityRole="button" disabled={saving} style={{ minHeight: 44, justifyContent: 'center' }}
            onPress={async () => {
              setSaving(true);
              try {
                await onBack();
              } catch {
                setSaving(false);
                toast({ message: 'Couldn’t return to sign in. Please try again.', icon: 'alert-circle-outline' });
              }
            }}>
            <Text style={{ color: colors.iris700, fontWeight: '700' }}>Back to sign in</Text>
          </Pressable>
        )}
        <Pressable onPress={PHOTO_UPLOADS ? pickPhoto : undefined} disabled={!PHOTO_UPLOADS} style={styles.photoWrap} accessibilityRole={PHOTO_UPLOADS ? 'button' : 'image'} accessibilityLabel={PHOTO_UPLOADS ? (photo ? 'Change profile photo' : 'Add a profile photo') : 'Your initials'}>
          <View style={[styles.photo, { backgroundColor: avatarColorFor(me || 'new') }]}>
            {photo && photoUri ? <Image source={{ uri: photoUri }} style={{ width: '100%', height: '100%' }} /> : art ? <AvatarArt image={art} /> : <Text style={styles.initials}>{initials}</Text>}
          </View>
          {PHOTO_UPLOADS && (
            <View style={styles.photoBadge}>
              <Ionicons name="camera" size={14} color={colors.white} />
            </View>
          )}
        </Pressable>
        <View style={styles.photoLinks}>
          <Pressable onPress={() => setPicking(true)} hitSlop={8} accessibilityRole="button">
            <Text style={styles.photoLink}>{art ? 'Change artwork' : 'Choose an artwork'}</Text>
          </Pressable>
          {(photo || art) && (
            <Pressable
              onPress={() => {
                setPhoto(undefined);
                setAvatarArt(undefined);
              }}
              hitSlop={8}
              accessibilityRole="button">
              <Text style={styles.photoLink}>{photo ? 'Remove photo' : 'Remove artwork'}</Text>
            </Pressable>
          )}
        </View>
        <ArtEmojiPicker
          avatar
          visible={picking}
          selected={art ? avatarArt : undefined}
          onPick={(a) => {
            setAvatarArt(a.id);
            setPhoto(undefined);
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />

        <Text style={styles.label}>Name</Text>
        <TextInput defaultValue={existing?.name ?? ''} onChangeText={setName} placeholder="e.g. Maya Chen" placeholderTextColor={colors.muted} style={styles.input} maxLength={50} autoComplete="name" textContentType="name" accessibilityLabel="Name" />

        <Text style={styles.label}>Handle</Text>
        <View style={styles.handleRow}>
          <Text style={styles.at}>@</Text>
          <TextInput
            value={handle}
            onChangeText={(t) => setHandle(t.replace(/\s/g, '').toLowerCase())}
            placeholder="maya.sees"
            placeholderTextColor={colors.muted}
            style={[styles.input, styles.handleInput]}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            accessibilityLabel="Handle"
          />
          <View style={styles.handleStatus}>
            {handleState === 'checking' && <ActivityIndicator size="small" color={colors.iris600} />}
            {handleState === 'ok' && <Ionicons name="checkmark-circle" size={20} color={colors.stem} accessibilityLabel="Available" />}
            {(handleState === 'taken' || handleState === 'invalid') && <Ionicons name="close-circle" size={20} color="#B3261E" />}
          </View>
        </View>
        <Text style={[styles.hint, (handleState === 'taken' || handleState === 'invalid') && styles.hintBad]} accessibilityLiveRegion="polite">
          {handleState === 'taken' ? `@${h} is taken. Try another.` : handleState === 'invalid' ? 'Use 3–20 letters, numbers, dots or underscores.' : handleState === 'ok' && h !== existing?.handle ? `@${h} is available.` : 'How friends find you. Letters, numbers, dots and underscores.'}
        </Text>

        <Text style={styles.label}>Bio (optional)</Text>
        <TextInput defaultValue={existing?.bio ?? ''} maxLength={BIO_LIMIT} onChangeText={setBio} placeholder="What do you love to see?" placeholderTextColor={colors.muted} style={[styles.input, styles.bio]} multiline accessibilityLabel="Bio" />
        <Text style={[styles.hint, { textAlign: 'right' }]}>
          {bio.length}/{BIO_LIMIT}
        </Text>

        <Pressable onPress={save} disabled={!canSave} style={[styles.submit, !canSave && { opacity: 0.45 }]} accessibilityRole="button" accessibilityState={{ disabled: !canSave }}>
          {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.submitText}>{submitLabel}</Text>}
        </Pressable>
        {!!problem && !saving && <Text style={styles.problem}>{problem}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, paddingBottom: 40 },
  photoWrap: { alignSelf: 'center', marginTop: 4 },
  photo: { width: 104, height: 104, borderRadius: 52, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.iris200 },
  initials: { color: colors.white, fontSize: 38, fontWeight: '700' },
  photoBadge: { position: 'absolute', right: 2, bottom: 2, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.iris700, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  photoLinks: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 10 },
  photoLink: { color: colors.iris700, fontWeight: '700' },
  label: { fontWeight: '800', color: colors.iris800, fontSize: 12, marginTop: 20, marginBottom: 8 },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink, ...noWebOutline },
  handleRow: { flexDirection: 'row', alignItems: 'center' },
  at: { position: 'absolute', left: 14, zIndex: 1, fontSize: 16, color: colors.muted },
  handleInput: { flex: 1, paddingLeft: 30, paddingRight: 40 },
  handleStatus: { position: 'absolute', right: 12 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 6 },
  hintBad: { color: '#B3261E', fontWeight: '600' },
  bio: { minHeight: 80, textAlignVertical: 'top' },
  submit: { marginTop: 24, backgroundColor: colors.iris700, borderRadius: radius.pill, paddingVertical: 15, alignItems: 'center', minHeight: 50, justifyContent: 'center' },
  submitText: { color: colors.white, fontWeight: '800', fontSize: 16 },
  problem: { color: colors.muted, textAlign: 'center', marginTop: 10, fontSize: 13 },
});
