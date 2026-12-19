import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import { DEFAULT_LOCATION } from '../data/seed';

export interface UserLocation {
  lat: number;
  lng: number;
  /** 'device' when we have a real fix; 'default' while waiting or when permission is denied. */
  source: 'device' | 'default';
  label: string;
}

/** Asks for foreground location on mount, falling back to DEFAULT_LOCATION. `request` asks again. */
export function useUserLocation() {
  const [location, setLocation] = useState<UserLocation>({ ...DEFAULT_LOCATION, source: 'default' });
  const mounted = useRef(true);

  const request = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const fix = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      if (mounted.current) setLocation({ lat: fix.coords.latitude, lng: fix.coords.longitude, source: 'device', label: 'you' });
    } catch {
      // Location services off or unsupported (e.g. some web views): keep the default.
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    request();
    return () => {
      mounted.current = false;
    };
  }, [request]);

  return { location, request };
}
