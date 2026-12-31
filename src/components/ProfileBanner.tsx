import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BannerImage, User } from '../data/types';
import { haptics } from '../feedback';
import { PHOTO_UPLOADS } from '../config';
import { artworkById, useStore } from '../store';
import { colors, radius } from '../theme';
import { ArtImage } from './ArtImage';
import { BannerAdjuster } from './BannerAdjuster';
import { BannerPhoto } from './BannerPhoto';
import { useToast } from './Toast';

export const BANNER_HEIGHT = 190;

/**
 * The artwork across the top of a profile: an uploaded banner, else the person's favorite artwork,
 * else solid violet. On your own profile, buttons change or adjust it, and the gear opens settings.
 */
export function ProfileBanner({ user, isMe, onBack }: { user: User; isMe: boolean; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  const { setBanner, setBannerArtwork, posts } = useStore();
  const toast = useToast();
  /** The photo being positioned: a new one, or the current banner. */
  const [adjusting, setAdjusting] = useState<BannerImage>();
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
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (result.canceled || !result.assets[0]) return;
      const a = result.assets[0];
      setAdjusting({ uri: a.uri, width: a.width || 16, height: a.height || 9 });
    } catch {
      toast({ message: 'Couldn’t open your photos. Try again.', icon: 'alert-circle-outline' });
    }
  };

  const save = (photo: BannerImage) => {
    const before = uploaded;
    setBanner(photo);
    setAdjusting(undefined);
    haptics.success();
    toast({ message: 'Banner updated', icon: 'image', actionLabel: 'Undo', onAction: () => setBanner(before) });
  };

  const remove = () => {
    const before = uploaded;
    setBanner(undefined);
    setAdjusting(undefined);
    toast({ message: 'Banner photo removed', icon: 'image-outline', actionLabel: 'Undo', onAction: () => setBanner(before) });
  };

  return (
    <View style={{ height: BANNER_HEIGHT + insets.top }}>
      {uploaded ? (
        <BannerPhoto photo={uploaded} frame={uploaded.frame} />
      ) : favorite ? (
        <ArtImage artwork={favorite} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.iris800 }]} />
      )}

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

      {/* Either side of the profile photo, which overlaps the middle. */}
      {isMe && uploaded && (
        <Pressable onPress={() => setAdjusting(uploaded)} style={[styles.editBtn, { left: 12 }]} accessibilityRole="button" accessibilityLabel="Adjust banner">
          <Ionicons name="move-outline" size={14} color={colors.white} />
          <Text style={styles.editText}>Adjust</Text>
        </Pressable>
      )}
      {isMe && (
        <Pressable onPress={change} style={[styles.editBtn, { right: 12 }]} accessibilityRole="button" accessibilityLabel="Change banner">
          <Ionicons name="image-outline" size={14} color={colors.white} />
          <Text style={styles.editText}>{uploaded ? 'Change' : 'Change banner'}</Text>
        </Pressable>
      )}
      {!uploaded && favorite && (
        <Text style={styles.credit} numberOfLines={1}>
          {favorite.title} · {favorite.artist}
        </Text>
      )}
      {adjusting && <BannerAdjuster photo={adjusting} user={user} height={BANNER_HEIGHT + insets.top} onCancel={() => setAdjusting(undefined)} onSave={save} onRemove={adjusting.uri === uploaded?.uri ? remove : undefined} />}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20,10,40,0.6)' },
  editBtn: { position: 'absolute', bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(20,10,40,0.6)' },
  editText: { color: colors.white, fontWeight: '700', fontSize: 12 },
  credit: { position: 'absolute', left: 12, bottom: 14, maxWidth: '32%', color: 'rgba(255,255,255,0.9)', fontSize: 10, fontStyle: 'italic', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 3 },
});
