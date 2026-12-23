import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ArtImage } from '../../components/ArtImage';
import { PlanCard } from '../../components/Plans';
import { usePlans } from '../../plans';
import { artworkById, exhibitionById, userOf, venueById } from '../../store';
import { colors, fonts, radius } from '../../theme';

/** Where a shared plan link lands: the show, who's going, and Going / Maybe / Can't go. */
export default function PlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { planById, loaded } = usePlans();
  const plan = planById(id);
  const show = plan && exhibitionById[plan.exhibitionId];

  if (!plan || !show) {
    return (
      <View style={styles.center}>
        {loaded ? (
          <>
            <Ionicons name="calendar-outline" size={36} color={colors.iris300} />
            <Text style={styles.gone}>This plan was cancelled or has already happened.</Text>
            <Pressable onPress={() => router.replace('/')} style={styles.homeBtn} accessibilityRole="button">
              <Text style={styles.homeText}>Go to Iris</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={colors.iris700} />
        )}
      </View>
    );
  }
  const venue = venueById[show.venueId];
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Pressable onPress={() => router.push(`/exhibition/${show.id}`)} style={styles.show} accessibilityRole="button" accessibilityLabel={`${show.title} at ${venue.name}`}>
        <ArtImage artwork={artworkById[show.artworkIds[0]]} style={styles.art} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.kicker}>{userOf(plan.hostId).name.split(' ')[0]} invited you to see</Text>
          <Text style={styles.title}>{show.title}</Text>
          <Text style={styles.venue}>{venue.name}, {venue.city}</Text>
        </View>
      </Pressable>
      <PlanCard plan={plan} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  gone: { color: colors.muted, fontSize: 15, textAlign: 'center' },
  homeBtn: { backgroundColor: colors.iris700, borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 12 },
  homeText: { color: colors.white, fontWeight: '800' },
  show: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  art: { width: 84, height: 84, borderRadius: radius.md },
  kicker: { color: colors.iris700, fontWeight: '700', fontSize: 13 },
  title: { fontFamily: fonts.serif, fontSize: 22, fontWeight: '700', color: colors.ink, marginTop: 2 },
  venue: { color: colors.muted, marginTop: 2 },
});
