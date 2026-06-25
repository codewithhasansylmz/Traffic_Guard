import * as Location from 'expo-location';
import { Coordinate } from '../types';

const DEFAULT: Coordinate = { latitude: 37.0662, longitude: 37.3833 };

export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentLocation(): Promise<Coordinate> {
  try {
    const granted = await requestLocationPermission();
    if (!granted) return DEFAULT;
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
  } catch {
    return DEFAULT;
  }
}

export function watchLocation(
  onUpdate: (coord: Coordinate) => void
): Promise<Location.LocationSubscription> {
  return Location.watchPositionAsync(
    { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 10 },
    (loc) => onUpdate({ latitude: loc.coords.latitude, longitude: loc.coords.longitude })
  );
}
