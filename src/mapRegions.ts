import { distanceKm, venueById } from './store';

export interface MapRegion {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
  venueIds: string[];
}

const CLUSTER_KM = 60;
const MIN_DELTA = 0.05;

const cityLabel = (city: string) => (/NYC|New York/.test(city) ? 'New York' : city);

/** Groups venues into city-sized map regions, nearest to `from` first. */
export function buildRegions(venueIds: string[], from: { lat: number; lng: number }): MapRegion[] {
  const clusters: string[][] = [];
  for (const id of venueIds) {
    const v = venueById[id];
    if (v.lat == null || v.lng == null) continue;
    const home = clusters.find((c) => distanceKm(venueById[c[0]], v) <= CLUSTER_KM);
    if (home) home.push(id);
    else clusters.push([id]);
  }
  return clusters
    .map((ids) => {
      const lats = ids.map((i) => venueById[i].lat!);
      const lngs = ids.map((i) => venueById[i].lng!);
      const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
      return {
        id: ids.slice().sort().join('+'),
        label: cityLabel(venueById[ids[0]].city),
        latitude: (minLat + maxLat) / 2,
        longitude: (minLng + maxLng) / 2,
        latitudeDelta: Math.max((maxLat - minLat) * 1.8, MIN_DELTA),
        longitudeDelta: Math.max((maxLng - minLng) * 1.8, MIN_DELTA),
        venueIds: ids,
      };
    })
    .sort((a, b) => distanceKm(from, { lat: a.latitude, lng: a.longitude }) - distanceKm(from, { lat: b.latitude, lng: b.longitude }));
}
