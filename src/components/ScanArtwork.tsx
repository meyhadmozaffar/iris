import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Exhibition, UserPhoto } from '../data/types';
import { isLocalPhoto } from '../firebase/photos';
import { DailyLimitError, scannerEnabled, sendPhoto, showWorks } from '../scanner';
import { colors, radius } from '../theme';

const collections = {
  world: 'Wikimedia Commons',
  gallery: 'Gallery artwork',
  iris: 'Reviewed Iris contribution',
  checklist: 'Exhibition checklist',
  cma: 'Cleveland Museum of Art',
  nga: 'National Gallery of Art',
  met: 'The Met',
  artic: 'Art Institute of Chicago',
  vgm: 'Van Gogh Museum',
  orsay: 'Musée d’Orsay',
  pompidou: 'Centre Pompidou',
  thyssen: 'Museo Nacional Thyssen-Bornemisza',
  moma: 'MoMA',
} as const;

type Match = {
  objectID: number;
  title: string;
  artistDisplayName: string;
  objectDate: string;
  medium?: string;
  collection?: string;
  country?: string;
  source: keyof typeof collections;
  thumbnail: string;
  artworkURL?: string;
};

type Props = {
  photo: UserPhoto;
  exhibition?: Exhibition;
  index: number;
  onApply: (names: { artworkTitle: string; artistName: string }) => void;
};

export function ScanArtwork({ photo, exhibition, index, onApply }: Props) {
  const [state, setState] = useState<'idle' | 'confirm' | 'busy' | 'error' | 'limit' | Match[]>('idle');
  const [unsure, setUnsure] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  if (!scannerEnabled || !isLocalPhoto(photo)) return null;

  function close() {
    active.current?.abort();
    active.current = null;
    setState('idle');
  }

  async function scan() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setState('busy');
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const { matches, maybe } = await sendPhoto(photo, controller.signal, { exhibition: exhibition?.id });
      const found = Array.isArray(matches) && !matches.length && maybe ? maybe : matches;
      if (!Array.isArray(found) || !found.every(m => m && Number.isInteger(m.objectID) &&
        typeof m.title === 'string' && typeof m.artistDisplayName === 'string' &&
        typeof m.objectDate === 'string' && (m.medium === undefined || typeof m.medium === 'string') && typeof m.thumbnail === 'string' &&
        (m.source !== 'world' || (typeof m.collection === 'string' && typeof m.country === 'string')) &&
        (m.source !== 'gallery' || (m.thumbnail === '' && typeof m.artworkURL === 'string' &&
          /^https:\/\/[a-z0-9.-]+\/exhibitions\/\d+\/works\/[\w.-]+\/?$/i.test(m.artworkURL) &&
          exhibition?.imageLink?.startsWith('https://' + m.artworkURL.split('/')[2] + '/'))) &&
        Object.prototype.hasOwnProperty.call(collections, m.source) && (m.thumbnail === '' || m.thumbnail.startsWith('data:image/jpeg;base64,')))) throw new Error();
      if (active.current === controller) {
        setUnsure(!matches.length && found.length > 0);
        setState(found.slice(0, 3));
      }
    } catch (error) {
      if (active.current === controller) setState(error instanceof DailyLimitError ? 'limit' : 'error');
    } finally {
      clearTimeout(timer);
      if (active.current === controller) active.current = null;
    }
  }

  if (state === 'idle') return (
    <Pressable onPress={() => setState('confirm')} accessibilityRole="button"
      accessibilityLabel={`Scan artwork in photo ${index + 1}`} style={styles.action}>
      <Ionicons name="image-outline" size={18} color={colors.iris700} />
      <Text style={styles.link}>Scan artwork</Text>
    </Pressable>
  );

  const browse = exhibition && (
    <BrowseWorks exhibition={exhibition} onApply={fields => { onApply(fields); close(); }} />
  );

  return (
    <View style={styles.panel}>
      <Text style={styles.title} accessibilityLiveRegion="polite">
        {state === 'busy' ? 'Searching collections…'
          : Array.isArray(state) ? state.length ? unsure ? state.length > 1 ? 'Is it one of these?' : 'Is it this?' : 'Select a match' : 'No close visual match' : 'Search for this artwork'}
      </Text>
      {state === 'confirm' && <Text style={styles.body}>Send a smaller photo{exhibition ? ' and the show ID' : ''} to Iris? {exhibition ? `Iris checks “${exhibition.title}” first, then museum collections.` : 'Iris checks museum collections.'} This search won’t save your photo.</Text>}
      {state === 'error' && <Text style={styles.body}>Scan unavailable. Check your connection or enter the details by hand.</Text>}
      {state === 'limit' && <Text style={styles.body}>That’s all the scans for today. Try again tomorrow, or enter the details by hand.</Text>}
      {Array.isArray(state) && !state.length && (
        <Text style={styles.body}>Dismiss and enter the details from the wall label.</Text>
      )}
      {Array.isArray(state) && state.length > 0 && unsure && (
        <Text style={styles.body}>{state.length > 1 ? 'These look alike. Check the title and year on the wall label, then tap the right one.' : 'Iris isn’t sure. Check the wall label, then tap the work if it’s right.'}</Text>
      )}
      {(state === 'confirm' || (Array.isArray(state) && !state.length)) && browse}
      {Array.isArray(state) && state.map(m => (
        <View key={m.source + m.objectID}>
        <Pressable accessibilityRole="button" style={styles.match}
          onPress={() => {
            onApply({ artworkTitle: m.title, artistName: m.artistDisplayName });
            close();
          }}>
          {m.thumbnail ? <Image source={{ uri: m.thumbnail }} contentFit="contain" style={styles.image} /> : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.link}>{m.title}</Text>
            <Text style={styles.body}>{m.source === 'world' ? [m.collection, m.country].join(' · ') : collections[m.source]}{exhibition && (m.source === 'iris' || m.source === 'checklist' || m.source === 'gallery') ? ` · ${exhibition.title}` : ''}</Text>
            <Text style={styles.body}>{[m.artistDisplayName, m.objectDate, m.medium].filter(Boolean).join(' · ')}</Text>
          </View>
        </Pressable>
        {m.source === 'world' && (
          <Pressable accessibilityRole="link" style={styles.action}
            onPress={() => Linking.openURL(`https://www.wikidata.org/wiki/Q${m.objectID}`).catch(() => setState('error'))}>
            <Text style={styles.link}>View artwork on Wikidata ↗</Text>
          </Pressable>
        )}
        {m.source === 'gallery' && m.artworkURL && (
          <Pressable accessibilityRole="link" style={styles.action}
            onPress={() => Linking.openURL(m.artworkURL!).catch(() => setState('error'))}>
            <Text style={styles.link}>View on gallery website ↗</Text>
          </Pressable>
        )}
        </View>
      ))}
      {Array.isArray(state) && state.length > 0 && unsure && browse}
      {Array.isArray(state) && state.some(m => m.source === 'artic') && (
        <Text style={styles.body}>Chicago data adapted from LINKS Foundation · CC BY 4.0</Text>
      )}
      <View style={styles.row}>
        {(state === 'confirm' || state === 'error') && (
          <Pressable accessibilityRole="button" style={styles.action} onPress={scan}>
            <Text style={styles.link}>{state === 'error' ? 'Retry' : 'Search'}</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" style={styles.action} onPress={close}>
          <Text style={styles.link}>{Array.isArray(state) ? unsure && state.length ? state.length > 1 ? 'None of these' : 'No, it isn’t' : 'Dismiss' : 'Cancel'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const sources = { ...collections, whitney: 'Whitney Museum' };
type Entry = Pick<Match, 'title' | 'artistDisplayName' | 'objectDate'> & { source: keyof typeof sources; whitneyId?: number | null };

function BrowseWorks({ exhibition, onApply }: Required<Pick<Props, 'exhibition' | 'onApply'>>) {
  const [rows, setRows] = useState<Entry[]>();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function load() {
    if (active.current) return;
    setStatus('loading');
    const controller = new AbortController();
    active.current = controller;
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const data = await showWorks(exhibition.id, controller.signal);
      if (!Array.isArray(data) || !data.every(w => w && typeof w.title === 'string' &&
        typeof w.artistDisplayName === 'string' && typeof w.objectDate === 'string' &&
        Object.prototype.hasOwnProperty.call(sources, w.source))) throw new Error();
      setRows(data);
      setStatus('idle');
    } catch {
      setStatus('error');
    } finally {
      clearTimeout(timer);
      active.current = null;
    }
  }

  if (!rows) return (
    <Pressable accessibilityRole="button" disabled={status === 'loading'} onPress={load} style={styles.action}>
      <Text style={styles.link}>{status === 'loading' ? 'Loading titles…' : status === 'error'
        ? 'Couldn’t load titles. Try again' : 'Choose from this show’s titles'}</Text>
    </Pressable>
  );
  if (!rows.length) return <Text style={styles.body}>No titles available for this show yet.</Text>;
  const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const terms = fold(query.trim()).split(/\s+/);
  const results = rows.filter(w => {
    const text = fold([w.title, w.artistDisplayName, w.objectDate, w.whitneyId].join(' '));
    return terms.every(t => text.includes(t));
  });
  return <>
    <Text style={styles.body}>Check the wall label before selecting. Related works may be in other shows.</Text>
    <TextInput style={styles.filter} value={query} onChangeText={value => { setPage(0); setQuery(value); }} placeholderTextColor={colors.muted}
      accessibilityLabel="Search titles, artists or years" placeholder="Title, artist or year" />
    {results.slice(page * 5, page * 5 + 5).map((w, i) => (
      <Pressable key={i} accessibilityRole="button" style={styles.entry}
        onPress={() => onApply({ artworkTitle: w.title, artistName: w.artistDisplayName })}>
        <Text style={styles.link}>{w.title}</Text>
        <Text style={styles.body}>{[w.artistDisplayName, w.objectDate, w.source === 'checklist'
          ? w.whitneyId ? 'Whitney checklist #' + w.whitneyId : sources.checklist : 'Related · ' + sources[w.source]].filter(Boolean).join(' · ')}</Text>
      </Pressable>
    ))}
    {!results.length && <Text style={styles.body}>No matching titles.</Text>}
    {results.length > 5 && <View style={styles.row}>
      {page > 0 && <Pressable accessibilityRole="button" style={styles.action} onPress={() => setPage(page - 1)}>
        <Text style={styles.link}>Previous</Text>
      </Pressable>}
      <Text style={[styles.body, { alignSelf: 'center' }]}>{page * 5 + 1}–{Math.min(page * 5 + 5, results.length)} of {results.length}</Text>
      {(page + 1) * 5 < results.length && <Pressable accessibilityRole="button" style={styles.action} onPress={() => setPage(page + 1)}>
        <Text style={styles.link}>Next</Text>
      </Pressable>}
    </View>}
  </>;
}

const styles = StyleSheet.create({
  filter: { backgroundColor: colors.white, paddingHorizontal: 8, minHeight: 44, color: colors.ink, borderRadius: radius.sm },
  entry: { minHeight: 44, justifyContent: 'center' },
  panel: { padding: 10, backgroundColor: colors.iris50, borderRadius: radius.md, gap: 6 },
  title: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  body: { color: colors.muted, fontSize: 13 },
  link: { color: colors.iris700, fontSize: 13, fontWeight: '700', flexShrink: 1 },
  action: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  match: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  image: { width: 48, height: 60 },
});
