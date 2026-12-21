import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { venues } from '../data/seed';
import { useStore } from '../store';
import { useToast } from './Toast';
import { colors, fonts, noWebOutline, radius } from '../theme';

function Field({ label, value, onChange, placeholder, optional }: { label: string; value: string; onChange: (s: string) => void; placeholder: string; optional?: boolean }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.fieldLabel}>
        {label}
        {optional && <Text style={styles.optional}> (optional)</Text>}
      </Text>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted} style={styles.input} accessibilityLabel={label} />
    </View>
  );
}

/** "Can't find it? Add it": a missing show with just its name, venue, and artist. */
export function AddShowForm({ initialTitle, onAdded, onCancel }: { initialTitle: string; onAdded: (exhibitionId: string) => void; onCancel: () => void }) {
  const { addExhibition } = useStore();
  const [title, setTitle] = useState(initialTitle);
  const [venueName, setVenueName] = useState('');
  const [venueId, setVenueId] = useState<string | undefined>();
  const [city, setCity] = useState('');
  const [artist, setArtist] = useState('');

  const q = venueName.trim().toLowerCase();
  const venueMatches = q && !venueId ? venues.filter((v) => v.name.toLowerCase().includes(q)).slice(0, 3) : [];
  const missing = !title.trim() ? 'Add the show’s name.' : !venueName.trim() ? 'Add the gallery or museum.' : !venueId && !city.trim() ? 'Add the city.' : undefined;

  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    if (missing || saving) return;
    setSaving(true);
    try {
      onAdded(await addExhibition({ title, artist, venueId, venueName, city }));
    } catch {
      toast({ message: 'Couldn’t add this show. Check your connection and try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Add a show</Text>
      <Text style={styles.sub}>Only the basics. We’ll check the details, and the gallery can claim it later.</Text>
      <Field label="Show name" value={title} onChange={setTitle} placeholder="e.g. Spring Paintings" />
      <View style={{ gap: 4 }}>
        <Field
          label="Gallery or museum"
          value={venueName}
          onChange={(s) => {
            setVenueName(s);
            setVenueId(undefined);
          }}
          placeholder="e.g. Ninth Street Gallery"
        />
        {venueMatches.map((v) => (
          <Pressable
            key={v.id}
            style={styles.match}
            onPress={() => {
              setVenueName(v.name);
              setVenueId(v.id);
              setCity(v.city);
            }}
            accessibilityRole="button"
          >
            <Text style={styles.matchText}>
              {v.name} <Text style={{ color: colors.muted }}>· {v.city}</Text>
            </Text>
          </Pressable>
        ))}
      </View>
      {!venueId && <Field label="City" value={city} onChange={setCity} placeholder="e.g. Brooklyn" />}
      <Field label="Artist" value={artist} onChange={setArtist} placeholder="e.g. Ama Okafor-Reyes" optional />

      <Pressable onPress={submit} disabled={saving} style={[styles.submit, !!missing && styles.submitBlocked]} accessibilityRole="button" accessibilityState={{ disabled: !!missing }} accessibilityHint={missing}>
        <Text style={styles.submitText}>{saving ? 'Saving…' : 'Add show'}</Text>
      </Pressable>
      {missing && <Text style={styles.hint}>{missing}</Text>}
      <Pressable onPress={onCancel} style={styles.cancel} accessibilityRole="button">
        <Text style={styles.cancelText}>Back to search</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.md, padding: 14, gap: 12, borderWidth: 1, borderColor: colors.line },
  title: { fontFamily: fonts.serif, fontSize: 18, fontWeight: '700', color: colors.ink },
  sub: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: -6 },
  fieldLabel: { color: colors.iris800, fontWeight: '700', fontSize: 13 },
  optional: { color: colors.muted, fontWeight: '500' },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: colors.ink, backgroundColor: colors.iris50, ...noWebOutline },
  match: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.sm, backgroundColor: colors.iris100 },
  matchText: { color: colors.ink, fontWeight: '600', fontSize: 13 },
  submit: { backgroundColor: colors.iris700, minHeight: 46, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  submitBlocked: { backgroundColor: colors.iris300 },
  submitText: { color: colors.white, fontWeight: '800', fontSize: 15 },
  hint: { color: colors.iris800, textAlign: 'center', fontSize: 12, fontWeight: '600', marginTop: -4 },
  cancel: { alignItems: 'center', minHeight: 36, justifyContent: 'center' },
  cancelText: { color: colors.iris700, fontWeight: '700', fontSize: 14 },
});
