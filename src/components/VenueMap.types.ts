import { MapRegion } from '../mapRegions';

export interface MapPin {
  /** Venue id. */
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle: string;
  /** Number of shows on view at this venue on the selected dates. */
  count: number;
  /** Any show here closes soon: drawn in gold. */
  closing: boolean;
}

export interface VenueMapProps {
  region: MapRegion;
  pins: MapPin[];
  selectedId?: string;
  onSelect: (venueId: string | undefined) => void;
  user?: { lat: number; lng: number };
}

export const MAP_HEIGHT = 240;
