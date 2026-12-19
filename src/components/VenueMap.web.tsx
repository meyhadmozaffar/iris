import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '../theme';
import { MAP_HEIGHT, VenueMapProps } from './VenueMap.types';

const GRID = 6;

/**
 * Web: react-native-maps has no web build, so pins are placed on a drawn map
 * using the same region bounds. Phones get the real street map.
 */
export function VenueMap({ region, pins, selectedId, onSelect, user }: VenueMapProps) {
  const [size, setSize] = useState({ w: 0, h: MAP_HEIGHT });
  const west = region.longitude - region.longitudeDelta / 2;
  const north = region.latitude + region.latitudeDelta / 2;
  const project = (lat: number, lng: number) => ({
    x: ((lng - west) / region.longitudeDelta) * size.w,
    y: ((north - lat) / region.latitudeDelta) * size.h,
  });
  const inView = (lat: number, lng: number) => {
    const { x, y } = project(lat, lng);
    return x >= 0 && x <= size.w && y >= 0 && y <= size.h;
  };

  return (
    <Pressable
      style={styles.map}
      onPress={() => onSelect(undefined)}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      accessibilityLabel={`Map of ${region.label} showing ${pins.length} venues`}
    >
      {Array.from({ length: GRID - 1 }, (_, i) => (
        <View key={`v${i}`} style={[styles.gridV, { left: `${((i + 1) / GRID) * 100}%` }]} />
      ))}
      {Array.from({ length: GRID - 1 }, (_, i) => (
        <View key={`h${i}`} style={[styles.gridH, { top: `${((i + 1) / GRID) * 100}%` }]} />
      ))}

      {size.w > 0 && user && inView(user.lat, user.lng) && (
        <View style={[styles.user, { left: project(user.lat, user.lng).x - 8, top: project(user.lat, user.lng).y - 8 }]} accessibilityLabel="You are here" />
      )}
      {size.w > 0 &&
        pins.map((p) => {
          const { x, y } = project(p.lat, p.lng);
          const selected = selectedId === p.id;
          const tint = p.closing ? colors.gold : selected ? colors.iris900 : colors.iris600;
          return (
            <Pressable
              key={p.id}
              onPress={() => onSelect(p.id)}
              style={[styles.pinWrap, { left: x - 15, top: y - 34 }, selected && { zIndex: 2 }]}
              accessibilityRole="button"
              accessibilityLabel={`${p.title}, ${p.count} ${p.count === 1 ? 'show' : 'shows'}`}
            >
              {selected && (
                <View style={styles.callout}>
                  <Text style={styles.calloutTitle} numberOfLines={1}>
                    {p.title}
                  </Text>
                  <Text style={styles.calloutSub} numberOfLines={1}>
                    {p.subtitle}
                  </Text>
                </View>
              )}
              <View style={[styles.pin, { backgroundColor: tint }, selected && styles.pinSelected]}>
                <Text style={[styles.pinText, p.closing && { color: colors.goldInk }]}>{p.count}</Text>
              </View>
              <View style={[styles.pinTip, { borderTopColor: tint }]} />
            </Pressable>
          );
        })}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  map: { backgroundColor: colors.iris50, height: MAP_HEIGHT, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(99, 66, 181, 0.10)' },
  gridH: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(99, 66, 181, 0.10)' },
  user: { position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: '#2F7CF6', borderWidth: 3, borderColor: colors.white },
  pinWrap: { position: 'absolute', width: 30, alignItems: 'center' },
  pin: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  pinSelected: { transform: [{ scale: 1.15 }] },
  pinText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  pinTip: { width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', marginTop: -2 },
  callout: { position: 'absolute', bottom: 44, minWidth: 150, maxWidth: 200, backgroundColor: colors.white, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: colors.line },
  calloutTitle: { fontWeight: '800', color: colors.ink, fontSize: 12 },
  calloutSub: { color: colors.muted, fontSize: 11 },
});
