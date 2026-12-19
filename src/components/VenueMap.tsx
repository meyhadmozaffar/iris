import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { colors, radius } from '../theme';
import { MAP_HEIGHT, VenueMapProps } from './VenueMap.types';

/** iOS / Android: the platform map (Apple Maps or Google Maps) with a pin per venue. */
export function VenueMap({ region, pins, selectedId, onSelect, user }: VenueMapProps) {
  const ref = useRef<MapView>(null);

  useEffect(() => {
    ref.current?.animateToRegion(region, 450);
  }, [region]);

  return (
    <MapView
      ref={ref}
      style={styles.map}
      initialRegion={region}
      showsUserLocation={!!user}
      showsPointsOfInterests={false}
      toolbarEnabled={false}
      onPress={() => onSelect(undefined)}
      accessibilityLabel={`Map of ${region.label} showing ${pins.length} venues`}
    >
      {pins.map((p) => (
        <Marker
          key={p.id}
          identifier={p.id}
          coordinate={{ latitude: p.lat, longitude: p.lng }}
          title={p.title}
          description={p.subtitle}
          pinColor={p.closing ? colors.gold : selectedId === p.id ? colors.iris900 : colors.iris600}
          onPress={() => onSelect(p.id)}
          stopPropagation
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { height: MAP_HEIGHT, borderRadius: radius.md, overflow: 'hidden' },
});
