import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { User } from '../data/types';
import { haptics } from '../feedback';
import { PHOTO_UPLOADS } from '../config';
import { artworkById, useStore } from '../store';
import { colors, radius } from '../theme';
import { ArtImage } from './ArtImage';
import { useToast } from './Toast';

export const BANNER_HEIGHT = 190;

/**
 * The artwork across the top of a profile: an uploaded banner, else the person's favorite artwork,
 * else the iris gradient. On your own profile, a button changes or resets it, and the gear opens settings.
 */
export function ProfileBanner({ user, isMe, onBack }: { user: User; isMe: boolean; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  const { setBanner, setBannerArtwork, posts } = useStore();
  const toast = useToast();
  const uploaded = user.banner ?? undefined;
  const favorite = user.bannerArtworkId ? artworkById[user.bannerArtworkId] : undefined;

  /** Without photo uploads: step through the art from your visits, then the rest of the catalog. */
  const nextArtwork = () => {
    const mine = posts.filter((p) => p.userId === user.id).map((p) => p.artworkId);
    const choices = [...new Set([...mine, ...Object.keys(artworkById)])].filter((id) => artworkById[id] && !artworkById[id].standIn);
    if (!choices.length) return;
    const before = user.bannerArtworkId;
    const next = choices[(choices.indexOf(before ?? '') + 1) % choices.length];
    setBannerArtwork(next);
    haptics.tap();
    toast({ message: `Banner: ${artworkById[next].title}`, icon: 'image', actionLabel: 'Undo', onAction: () => setBannerArtwork(before) });
  };

  const change = async () => {
    if (!PHOTO_UPLOADS) return nextArtwork();
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        toast({ message: 'Allow photo access in Settings to choose a banner.', icon: 'lock-closed-outline' });
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [16, 9] });
      if (result.canceled || !result.assets[0]) return;
      const a = result.assets[0];
      const before = uploaded;
      setBanner({ uri: a.uri, width: a.width || 16, height: a.height || 9 });
      haptics.success();
      toast({ message: 'Banner updated', icon: 'image', actionLabel: 'Undo', onAction: () => setBanner(before) });
    } catch {
      toast({ message: 'Couldn’t open your photos. Try again.', icon: 'alert-circle-outline' });
    }
  };

  const reset = () => {
    const before = uploaded;
    setBanner(undefined);
    toast({ message: 'Banner reset', icon: 'image-outline', actionLabel: 'Undo', onAction: () => setBanner(before) });
  };

  return (
    <View style={{ height: BANNER_HEIGHT + insets.top }}>
      {uploaded || favorite ? (
        <ArtImage
          artwork={favorite ?? { id: 'banner', title: '', artist: '', year: '', aspect: 16 / 9, palette: [colors.iris800, colors.iris600, colors.iris300, colors.iris900] }}
          photo={uploaded}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <LinearGradient colors={[colors.iris800, colors.iris600, colors.iris300]} style={StyleSheet.absoluteFill} />
      )}
      {/* Darken the top so the back and settings buttons stay readable over any image. */}
      <LinearGradient colors={['rgba(20,10,40,0.55)', 'rgba(20,10,40,0)']} style={[styles.topScrim, { height: insets.top + 64 }]} />

      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        {onBack ? (
          <Pressable onPress={onBack} accessibilityRole="button" hitSlop={10} style={styles.iconBtn} accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={24} color={colors.white} />
          </Pressable>
        ) : (
          <View />
        )}
        {isMe && (
          <Pressable onPress={() => router.push('/settings')} hitSlop={10} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Settings">
            <Ionicons name="settings-outline" size={20} color={colors.white} />
          </Pressable>
        )}
      </View>

      {isMe && (
        <View style={styles.editRow}>
          {uploaded && (
            <Pressable onPress={reset} style={styles.editBtn} accessibilityRole="button" accessibilityLabel="Reset banner to your favorite artwork">
              <Ionicons name="refresh" size={14} color={colors.white} />
            </Pressable>
          )}
          <Pressable onPress={change} style={styles.editBtn} accessibilityRole="button">
            <Ionicons name="image-outline" size={14} color={colors.white} />
            <Text style={styles.editText}>Change banner</Text>
          </Pressable>
        </View>
      )}
      {!uploaded && favorite && (
        <Text style={styles.credit} numberOfLines={1}>
          {favorite.title} · {favorite.artist}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  topScrim: { position: 'absolute', top: 0, left: 0, right: 0 },
  topBar: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20,10,40,0.35)' },
  editRow: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', gap: 8 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(20,10,40,0.6)' },
  editText: { color: colors.white, fontWeight: '700', fontSize: 12 },
  credit: { position: 'absolute', left: 12, bottom: 14, maxWidth: '32%', color: 'rgba(255,255,255,0.9)', fontSize: 10, fontStyle: 'italic', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 3 },
});
