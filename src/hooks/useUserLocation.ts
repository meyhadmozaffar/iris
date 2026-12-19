import * as Location from 'expo-location';
import { useEffect, useSyncExternalStore } from 'react';

import { DEFAULT_LOCATION } from '../data/seed';

export interface UserLocation {
  lat: number;
  lng: number;
  source: 'device' | 'default';
  label: string;
}

const fallback: UserLocation = { ...DEFAULT_LOCATION, source: 'default' };
let current = fallback;
let pending: Promise<void> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) current = fallback;
  };
}

async function locate() {
  let next = fallback;
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const fix = (await Location.getLastKnownPositionAsync({ maxAge: 300_000 })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      next = { lat: fix.coords.latitude, lng: fix.coords.longitude, source: 'device', label: 'you' };
    }
  } catch {
    // Location unavailable. Keep the default city.
  }
  if (listeners.size) {
    current = next;
    listeners.forEach((notify) => notify());
  }
}

function request() {
  pending ??= locate().finally(() => { pending = undefined; });
  return pending;
}

export function useUserLocation() {
  const location = useSyncExternalStore(subscribe, () => current, () => fallback);
  useEffect(() => {
    if (current === fallback) void request();
  }, []);
  return { location, request };
}
