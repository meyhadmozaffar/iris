import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { GestureResponderEvent, Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BannerFrame, CENTRED, MAX_ZOOM, moveFrame } from '../bannerFrame';
import { BannerImage, User } from '../data/types';
import { colors, radius } from '../theme';
import { BannerPhoto } from './BannerPhoto';
import { Avatar } from './ui';

/** The middle of the fingers on the screen, and how far apart they are. */
function fingers(e: GestureResponderEvent) {
  const touches = e.nativeEvent.touches?.length ? e.nativeEvent.touches : [e.nativeEvent];
  const [a, b] = touches;
  if (!b) return { count: 1, x: a.pageX, y: a.pageY, apart: 1 };
  return { count: 2, x: (a.pageX + b.pageX) / 2, y: (a.pageY + b.pageY) / 2, apart: Math.max(1, Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY)) };
}

/** Drag and zoom a banner photo. The preview is the same size and place as the banner on the profile. */
export function BannerAdjuster({ photo, user, height, onCancel, onSave, onRemove }: { photo: BannerImage; user: User; height: number; onCancel: () => void; onSave: (photo: BannerImage) => void; onRemove?: () => void }) {
  const { width } = useWindowDimensions();
  const [size, setSize] = useState({ width: photo.width, height: photo.height });
  const [frame, setFrame] = useState<BannerFrame>(photo.frame ?? CENTRED);
  const start = useRef<ReturnType<typeof fingers> & { frame: BannerFrame }>(undefined);
  const box = { width, height };

  const begin = (e: GestureResponderEvent) => {
    start.current = { ...fingers(e), frame };
  };
  const drag = (e: GestureResponderEvent) => {
    const now = fingers(e);
    const from = start.current;
    // A finger was added or lifted: carry on from here.
    if (!from || from.count !== now.count) return begin(e);
    setFrame(moveFrame(size, box, from.frame, now.x - from.x, now.y - from.y, (from.frame.zoom * now.apart) / from.apart));
  };
  const zoomBy = (factor: number) => setFrame((f) => moveFrame(size, box, f, 0, 0, f.zoom * factor));

  return (
    <Modal visible animationType="fade" onRequestClose={onCancel}>
      <View style={styles.screen}>
        <View
          style={[{ height }, styles.preview]}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={begin}
          onResponderMove={drag}
          testID="banner-preview"
        >
          <BannerPhoto photo={{ ...photo, ...size }} frame={frame} onSize={setSize} />
        </View>
        <View style={styles.avatar} pointerEvents="none">
          <Avatar user={user} size={96} />
        </View>
        <View style={styles.controls}>
          <Text style={styles.title}>Adjust your banner</Text>
          <Text style={styles.hint}>Drag the photo to move it. Pinch, or use the buttons, to zoom.</Text>
          <View style={styles.zoom}>
            <Zoom icon="remove" label="Zoom out" disabled={frame.zoom <= 1} onPress={() => zoomBy(1 / 1.2)} />
            <Text style={styles.percent}>{Math.round(frame.zoom * 100)}%</Text>
            <Zoom icon="add" label="Zoom in" disabled={frame.zoom >= MAX_ZOOM} onPress={() => zoomBy(1.2)} />
          </View>
          <Pressable onPress={() => onSave({ ...photo, ...size, frame })} style={styles.save} accessibilityRole="button">
            <Text style={styles.saveText}>Save banner</Text>
          </Pressable>
          <Pressable onPress={onCancel} style={styles.cancel} accessibilityRole="button">
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          {onRemove && (
            <Pressable onPress={onRemove} style={styles.cancel} accessibilityRole="button">
              <Text style={[styles.cancelText, { color: '#B3261E' }]}>Remove photo</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

function Zoom({ icon, label, onPress, disabled }: { icon: 'add' | 'remove'; label: string; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.zoomBtn, disabled && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}>
      <Ionicons name={icon} size={24} color={colors.iris700} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.iris50 },
  // On the web, stops the page scrolling or selecting text while dragging.
  preview: { ...Platform.select({ web: { touchAction: 'none', userSelect: 'none', cursor: 'move' } as object, default: {} }) },
  avatar: { alignSelf: 'center', marginTop: -48, borderRadius: 54, padding: 4, backgroundColor: colors.iris50 },
  controls: { paddingHorizontal: 24, paddingTop: 18, alignItems: 'center', width: '100%', maxWidth: 420, alignSelf: 'center' },
  title: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  hint: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 6 },
  zoom: { flexDirection: 'row', alignItems: 'center', gap: 18, marginVertical: 22 },
  zoomBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.iris300 },
  percent: { color: colors.ink, fontWeight: '700', fontSize: 15, minWidth: 52, textAlign: 'center' },
  save: { alignSelf: 'stretch', minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.iris700, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: colors.white, fontWeight: '800', fontSize: 16 },
  cancel: { minHeight: 48, paddingHorizontal: 24, justifyContent: 'center', marginTop: 6 },
  cancelText: { color: colors.iris700, fontWeight: '700', fontSize: 15 },
});
