/** Thrown when the map cannot be shown (no key set, or the script did not load). Forms fall back to typed values. */
export class MapsUnavailableError extends Error {
  constructor(message = "The map is not available.") {
    super(message);
    this.name = "MapsUnavailableError";
  }
}

let loading: Promise<typeof google.maps> | null = null;

/**
 * Loads the Google Maps script once (with the places library, for address search) and gives back `google.maps`.
 * The key comes from `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. A maps key is public by design, so it must be restricted to
 * our own domains in the Google Cloud console instead (the old Angular code carried two unrestricted keys).
 */
export function loadGoogleMaps(): Promise<typeof google.maps> {
  if (typeof window === "undefined") return Promise.reject(new MapsUnavailableError());
  if (window.google?.maps?.places) return Promise.resolve(window.google.maps);
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!key) return Promise.reject(new MapsUnavailableError("No Google Maps key is set."));
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places&language=en`;
    script.async = true;
    script.onload = () =>
      window.google?.maps?.places
        ? resolve(window.google.maps)
        : reject(new MapsUnavailableError("The map did not start."));
    script.onerror = () => {
      loading = null; // allow another try
      reject(new MapsUnavailableError("The map script could not be loaded."));
    };
    document.head.appendChild(script);
  });
  return loading;
}
