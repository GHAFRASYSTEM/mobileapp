import * as Location from 'expo-location';

// Reads the phone's current position for attendance check-in.
// Never logs coordinates.

export type LocationCoords = {
  latitude:  number;
  longitude: number;
  accuracy:  number;   // metres, always > 0
};

export type LocationFailureReason =
  | 'services_off'   // GPS / location services switched off
  | 'denied'         // permission refused, can ask again
  | 'blocked'        // permission refused, must be changed in Settings
  | 'unavailable';   // no fix, or no usable accuracy

export type LocationResult =
  | { ok: true;  coords: LocationCoords }
  | { ok: false; reason: LocationFailureReason };

export async function getCurrentLocation(): Promise<LocationResult> {
  try {
    const servicesOn = await Location.hasServicesEnabledAsync();
    if (!servicesOn) return { ok: false, reason: 'services_off' };

    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== Location.PermissionStatus.GRANTED) {
      return { ok: false, reason: perm.canAskAgain === false ? 'blocked' : 'denied' };
    }

    // The first fix indoors is often coarse (100 m+). Watch for a few seconds
    // and keep the most accurate reading, stopping early once it's good.
    const position = await bestFix();
    if (!position) return { ok: false, reason: 'unavailable' };

    const { latitude, longitude, accuracy } = position.coords;

    // The backend requires accuracy > 0.
    if (
      typeof accuracy !== 'number' || !Number.isFinite(accuracy) || accuracy <= 0 ||
      !Number.isFinite(latitude) || !Number.isFinite(longitude)
    ) {
      return { ok: false, reason: 'unavailable' };
    }

    return { ok: true, coords: { latitude, longitude, accuracy } };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

const GOOD_ENOUGH_M = 25;
const MAX_WAIT_MS   = 8000;

async function bestFix(): Promise<Location.LocationObject | null> {
  let best: Location.LocationObject | null = null;
  const consider = (p: Location.LocationObject) => {
    const a = p.coords.accuracy ?? Infinity;
    if (!best || a < (best.coords.accuracy ?? Infinity)) best = p;
  };

  // A recent cached fix gives an instant answer if it's already precise
  const last = await Location.getLastKnownPositionAsync({ maxAge: 15_000, requiredAccuracy: GOOD_ENOUGH_M }).catch(() => null);
  if (last) return last;

  let done!: () => void;
  const waited = new Promise<void>(r => { done = r; });
  const timer = setTimeout(() => done(), MAX_WAIT_MS);

  const subPromise = Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
    p => {
      consider(p);
      if ((p.coords.accuracy ?? Infinity) <= GOOD_ENOUGH_M) done();
    },
  ).catch(() => { done(); return null; });

  try {
    await waited;
  } finally {
    clearTimeout(timer);
    (await subPromise)?.remove();   // always stop the GPS watch
  }

  if (best) return best;
  // Last resort: a single high-accuracy read
  return Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest }).catch(() => null);
}
