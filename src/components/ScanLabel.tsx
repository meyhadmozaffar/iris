import { Ionicons } from '@expo/vector-icons';
import { requireOptionalNativeModule } from 'expo';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Exhibition, UserPhoto } from '../data/types';
import { isLocalPhoto } from '../firebase/photos';
import { DailyLimitError, sendPhoto, submissionsEnabled } from '../scanner';
import { colors, radius } from '../theme';
import { LabelFields, readLabelDetails } from '../wallLabel';
import { useToast } from './Toast';

const scanner = Platform.OS === 'web' ? null :
  requireOptionalNativeModule<{ readLabel(uri: string): Promise<string[]> }>('IrisLabel');

type Props = {
  index: number;
  exhibition?: Exhibition;
  photo: UserPhoto;
  onApply: (fields: LabelFields) => void;
};

const empty = { artworkTitle: '', artistName: '', year: '', medium: '' };
const fields = [
  ['artworkTitle', 'Artwork title', 200], ['artistName', 'Artist', 160],
  ['year', 'Year (optional)', 48], ['medium', 'Medium (optional)', 160],
] as const;

export function ScanLabel({ index, exhibition, photo, onApply }: Props) {
  const toast = useToast();
  const [stage, setStage] = useState<'closed' | 'choose' | 'edit' | 'confirm'>('closed');
  const [values, setValues] = useState(empty);
  const [method, setMethod] = useState<'ocr' | 'transcribed'>('transcribed');
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState('');
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const canShare = submissionsEnabled && exhibition && isLocalPhoto(photo);
  if (!scanner && !canShare) return null;

  function enterManually() {
    setMethod('transcribed');
    setValues(empty);
    setStage('edit');
  }

  async function read(camera: boolean) {
    if (!scanner || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        toast({ message: 'Allow camera access or choose a label from photos.' });
        return;
      }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9,
          preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible });
      if (result.canceled || controller.signal.aborted) return;
      const details = readLabelDetails(await scanner.readLabel(result.assets[0].uri));
      if (controller.signal.aborted) return;
      if (!details.artworkTitle && !details.artistName) {
        toast({ message: 'Couldn’t read the label. Enter the details below.' });
        enterManually();
        return;
      }
      setMethod('ocr');
      setValues({ ...empty, ...details });
      setStage('edit');
    } catch {
      if (!controller.signal.aborted) toast({ message: 'Couldn’t open the label. Try typing it instead.' });
    } finally {
      active.current = null;
      setBusy(false);
    }
  }

  const title = values.artworkTitle.trim();
  const artist = values.artistName.trim();
  function apply() {
    onApply({ artworkTitle: title, artistName: artist });
    setStage('closed');
  }

  async function share() {
    if (!canShare || !exhibition || !title || !artist || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const result = await sendPhoto(photo, controller.signal, {
        exhibition: exhibition.id, showTitle: exhibition.title, title, artist, method,
        year: values.year.trim(), medium: values.medium.trim(), permission: true,
      });
      if (!Number.isInteger(result.id) || !['pending', 'approved'].includes(result.status)) throw new Error();
      if (controller.signal.aborted) return;
      setReceipt(result.status === 'approved' ? 'Already in this show’s collection.' : 'Submitted for review · #' + result.id);
      apply();
    } catch (error) {
      if (active.current === controller) toast({ message: error instanceof DailyLimitError
        ? 'That’s all the submissions for today. Use these details for your visit only.'
        : error instanceof Error && error.message === 'Duplicate label'
        ? 'This photo already has a different label. Use these details for your visit only.'
        : 'Submission unconfirmed. Retry or use details only.' });
    } finally {
      clearTimeout(timer);
      active.current = null;
      setBusy(false);
    }
  }

  if (stage === 'closed') return (
    <View>
      <Pressable onPress={() => scanner ? setStage('choose') : enterManually()} accessibilityRole="button"
        accessibilityLabel={`Pair wall label with photo ${index + 1}`} style={styles.action}>
        <Ionicons name="scan-outline" size={18} color={colors.iris700} />
        <Text style={styles.link}>Pair wall label</Text>
      </Pressable>
      {!!receipt && <Text accessibilityLiveRegion="polite" style={styles.note}>{receipt}</Text>}
    </View>
  );

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>Label for photo {index + 1}</Text>
      {!!exhibition && <Text style={styles.note}>{exhibition.title}</Text>}
      {stage === 'choose' && <>
        <Text style={styles.note}>The label photo stays on this device.</Text>
        <Action disabled={busy} onPress={() => read(true)}>Scan with camera</Action>
        <Action disabled={busy} onPress={() => read(false)}>Choose label photo</Action>
        <Action disabled={busy} onPress={enterManually}>Type from label</Action>
      </>}
      {stage === 'edit' && <>
        {fields.slice(0, canShare ? 4 : 2).map(([key, label, limit]) => (
          <TextInput key={key} value={values[key]} placeholder={label} accessibilityLabel={label}
            style={styles.input} placeholderTextColor={colors.muted} maxLength={limit}
            onChangeText={value => setValues(current => ({ ...current, [key]: value }))} />
        ))}
        <Action onPress={() => setValues({ ...values, artistName: values.artworkTitle, artworkTitle: values.artistName })}>Swap title and artist</Action>
        {canShare && <Text style={styles.note}>Only title and artist go on your visit.</Text>}
        <Action disabled={!title && !artist} onPress={apply}>{canShare ? 'Use for visit only' : 'Use these details'}</Action>
        {canShare && !receipt && <Action disabled={!title || !artist} onPress={() => setStage('confirm')}>Review contribution</Action>}
      </>}
      {stage === 'confirm' && <>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.note}>{[artist, values.year, values.medium].filter(Boolean).join(' · ')}</Text>
        <Text style={styles.note}>Submit separately from the visit? Iris keeps a thumbnail, visual features and these details for this show. After review, others can see them when scanning. Deleting the visit won’t remove the contribution.</Text>
        <Text style={styles.note}>By submitting, I confirm the label is correct and I have permission to share the artwork photo.</Text>
        <Action disabled={busy} onPress={share}>Submit for review</Action>
        <Action disabled={busy} onPress={() => setStage('edit')}>Back to edit</Action>
      </>}
      {busy && <Text accessibilityLiveRegion="polite" style={styles.note}>{stage === 'confirm' ? 'Submitting…' : 'Reading label…'}</Text>}
      <Action disabled={busy} onPress={() => setStage('closed')}>Cancel</Action>
    </View>
  );
}

function Action({ children, onPress, disabled }: { children: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} accessibilityRole="button"
      style={[styles.action, disabled && { opacity: 0.5 }]}>
      <Text style={styles.link}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 6, padding: 10, backgroundColor: colors.iris50, borderRadius: radius.md },
  action: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  link: { color: colors.iris700, fontSize: 13, fontWeight: '700', flexShrink: 1 },
  title: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  note: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  input: { backgroundColor: colors.white, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line,
    minHeight: 44, fontSize: 14, paddingHorizontal: 8, color: colors.ink },
});
