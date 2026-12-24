import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ART_EMOJI, ArtEmoji, CityEmoji, REACTION_ART } from '../data/emoji';
import { artFor, cityEmojiFor } from '../data/reactions';
import { REACTIONS } from '../data/types';
import { colors, fonts, noWebOutline, radius } from '../theme';
import { AvatarArt } from './ui';

const basic: Record<string, string> = Object.fromEntries(REACTIONS.map((r) => [r.key, r.emoji]));

/** One reaction as it appears on screen: a regular emoji, or an art emoji image at the same size. */
export function ReactionGlyph({ rkey, size = 16 }: { rkey: string; size?: number }) {
  const art = artFor(rkey);
  if (art) return <Image source={art.image} style={{ width: size + 4, height: size + 4 }} accessibilityLabel={art.title} />;
  return <Text style={{ fontSize: size - 1 }}>{basic[rkey] ?? ''}</Text>;
}

/** A city's landmark stamp, or nothing for cities without one yet. */
export function CityStamp({ city, size = 18 }: { city: string | undefined; size?: number }) {
  const stamp = cityEmojiFor(city);
  if (!stamp) return null;
  return <Image source={stamp.image} style={{ width: size, height: size }} accessibilityLabel={`${stamp.city}: ${stamp.landmark}`} />;
}

export function cityStampFor(city: string | undefined): CityEmoji | undefined {
  return cityEmojiFor(city);
}

/**
 * A sheet of artworks to pick from: a short set of famous paintings for reactions,
 * or every framed artwork, with a search by title or artist, for profile pictures (`avatar`).
 */
export function ArtEmojiPicker({ visible, selected, avatar, onPick, onClose }: { visible: boolean; /** The chosen artwork's id. */ selected?: string; avatar?: boolean; onPick: (a: ArtEmoji) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = !avatar ? REACTION_ART : q ? ART_EMOJI.filter((a) => a.title.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q)) : ART_EMOJI;
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={avatar ? 'Close profile pictures' : 'Close art reactions'} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.head}>
          <Text style={styles.title}>{avatar ? 'Pick a profile picture' : 'React with art'}</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="close" size={24} color={colors.iris700} />
          </Pressable>
        </View>
        {avatar && <View style={styles.search}>
          <Ionicons name="search" size={16} color={colors.iris500} />
          <TextInput onChangeText={setQuery} placeholder="Mona Lisa, Van Gogh…" placeholderTextColor={colors.muted} style={[styles.input, noWebOutline]} autoCorrect={false} accessibilityLabel="Search profile pictures" />
        </View>}
        <FlatList
          data={shown}
          keyExtractor={(a) => a.id}
          numColumns={4}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 8 }}
          renderItem={({ item }) => {
            const on = selected === item.id;
            return (
              <Pressable onPress={() => onPick(item)} style={[styles.cell, on && styles.cellOn]} accessibilityRole="button" accessibilityLabel={avatar ? `Use ${item.title}, ${item.artist}` : `React with ${item.title}, ${item.artist}`} accessibilityState={{ selected: on }}>
                {avatar ? (
                  <View style={styles.round}>
                    <AvatarArt image={item.avatar} />
                  </View>
                ) : (
                  <Image source={artFor(`art:${item.id}`)?.image} style={styles.img} />
                )}
                <Text style={styles.label} numberOfLines={2}>{item.title}</Text>
              </Pressable>
            );
          }}
          ListEmptyComponent={<Text style={styles.empty}>No artworks match “{query.trim()}”.</Text>}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(20,12,40,0.35)' },
  sheet: { maxHeight: '72%', backgroundColor: colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 12, paddingTop: 14 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 10 },
  title: { fontFamily: fonts.serif, fontSize: 20, fontWeight: '700', color: colors.ink },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.iris50, borderRadius: radius.pill, paddingHorizontal: 12, marginBottom: 10 },
  input: { flex: 1, paddingVertical: 9, fontSize: 15, color: colors.ink },
  cell: { width: '25%', alignItems: 'center', paddingVertical: 8, borderRadius: radius.md },
  cellOn: { backgroundColor: colors.iris100 },
  round: { width: 60, height: 60, borderRadius: 30, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.iris200 },
  img: { width: 56, height: 56 },
  label: { fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 4, paddingHorizontal: 2 },
  empty: { color: colors.muted, textAlign: 'center', padding: 20 },
});
