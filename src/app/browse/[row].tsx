import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ExhibitionCard } from '../../components/ExhibitionCard';
import { LabelChip, ReasonChips } from '../../components/ReasonChips';
import { ourPicks } from '../../data/seed';
import { buildFeatured, formatDistance } from '../../featured';
import { useUserLocation } from '../../hooks/useUserLocation';
import { exhibitionById, useStore } from '../../store';
import { colors } from '../../theme';

const ROWS = {
  picks: { title: 'Our picks', intro: 'Shows our editors and galleries are excited about.' },
  featured: { title: 'Featured', intro: 'Shows near you, and shows that match what you’ve loved.' },
} as const;

/** Vertical feed behind the Our picks and Featured rows on Home. */
export default function BrowseRow() {
  const { row } = useLocalSearchParams<{ row: string }>();
  const { posts, me, catalog } = useStore();
  const { location } = useUserLocation();
  const featured = useMemo(() => buildFeatured(catalog, posts, location, catalog.length, me), [posts, location, catalog, me]);

  const config = row === 'picks' || row === 'featured' ? ROWS[row] : undefined;
  if (!config) return <Text style={{ padding: 40 }}>Nothing here.</Text>;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ title: config.title }} />
      <Text style={styles.intro}>
        {config.intro}
        {row === 'featured' && location.source === 'default' ? ` Showing distances from ${location.label}.` : ''}
      </Text>
      {row === 'picks'
        ? ourPicks.map((pick) => <ExhibitionCard key={pick.exhibitionId} exhibition={exhibitionById[pick.exhibitionId]} note={pick.note} chips={<LabelChip label={pick.label} />} />)
        : featured.map((item) => (
            <ExhibitionCard
              key={item.exhibition.id}
              exhibition={item.exhibition}
              distance={formatDistance(item.km)}
              chips={
                <View style={styles.chips}>
                  <ReasonChips item={item} />
                </View>
              }
            />
          ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  intro: { color: colors.muted, fontSize: 14, marginBottom: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
