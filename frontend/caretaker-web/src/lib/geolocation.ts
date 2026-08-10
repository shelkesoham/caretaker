const ACCURACY_THRESHOLD_METERS = 50;
const TIMEOUT_MS = 20000;

export interface AccuratePosition {
  latitude: number;
  longitude: number;
  accuracy: number;
}

/**
 * Gets an accurate position by watching for the best fix.
 *
 * Flow:
 * 1. getCurrentPosition first — this triggers the browser permission prompt
 * 2. Then watchPosition for better accuracy
 * 3. Return when accuracy is good enough or timeout
 */
export function getAccuratePosition(): Promise<AccuratePosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation not supported'));
      return;
    }

    let best: AccuratePosition | null = null;
    let timeoutId: ReturnType<typeof setTimeout>;
    let watchId: number;

    const cleanup = () => {
      navigator.geolocation.clearWatch(watchId);
      clearTimeout(timeoutId);
    };

    const onPosition = (pos: GeolocationPosition) => {
      const { latitude, longitude, accuracy } = pos.coords;

      if (!best || accuracy < best.accuracy) {
        best = { latitude, longitude, accuracy };
      }

      if (accuracy <= ACCURACY_THRESHOLD_METERS) {
        cleanup();
        resolve({ latitude, longitude, accuracy });
      }
    };

    const onError = (err: GeolocationPositionError) => {
      cleanup();
      reject(err);
    };

    // Step 1: getCurrentPosition triggers the permission prompt
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onPosition(pos);
        // Step 2: start watching for better accuracy
        watchId = navigator.geolocation.watchPosition(onPosition, onError, {
          enableHighAccuracy: true,
          timeout: TIMEOUT_MS,
          maximumAge: 0,
        });
      },
      onError,
      { enableHighAccuracy: true, timeout: TIMEOUT_MS, maximumAge: 0 },
    );

    timeoutId = setTimeout(() => {
      cleanup();
      if (best) {
        resolve(best);
      } else {
        reject(new Error('Timed out waiting for location'));
      }
    }, TIMEOUT_MS);
  });
}
