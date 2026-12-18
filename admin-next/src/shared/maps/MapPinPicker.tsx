"use client";

import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/shared/ui/Input";
import { Spinner } from "@/shared/ui/Loader";
import { loadGoogleMaps } from "./loadGoogleMaps";
import { parsePlace, type PlaceParts } from "./parsePlace";

export interface PickedPlace {
  address: string;
  latitude: number;
  longitude: number;
  parts: PlaceParts;
}

const NUMBER = (value: string) =>
  value.trim() === "" || !Number.isFinite(Number(value)) ? null : Number(value);

/**
 * An address search box and a map with a pin (Angular used `agm-map` and a Places autocomplete). The pin can be set by
 * choosing an address, clicking the map or dragging the pin; each time `onPick` gets the address, the position and the
 * address parts, so the form can fill province, district and so on.
 *
 * `onUnavailable` is told when the map cannot load (no key, offline), so the form can ask for the position by hand.
 */
export function MapPinPicker({
  value,
  onValueChange,
  latitude,
  longitude,
  center,
  onPick,
  onUnavailable,
  useCurrentLocation = false,
  placeholder = "Search for the store's address",
  invalid,
  id,
}: {
  /** The text in the search box (the stored address). */
  value: string;
  onValueChange: (text: string) => void;
  /** The pin's position as text, as the form keeps it. */
  latitude: string;
  longitude: string;
  /** Where the map starts when there is no pin yet. */
  center: { lat: number; lng: number };
  onPick: (place: PickedPlace) => void;
  onUnavailable?: () => void;
  /** With no pin yet, start at the person's current position (the browser asks permission), as the old form did. */
  useCurrentLocation?: boolean;
  placeholder?: string;
  invalid?: boolean;
  id?: string;
}) {
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const searchBox = useRef<HTMLDivElement>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const marker = useRef<google.maps.Marker | null>(null);
  // The latest callbacks, so the map listeners (made once) never call an old one.
  const handlers = useRef({ onPick, onUnavailable, value, latitude });
  useEffect(() => {
    handlers.current = { onPick, onUnavailable, value, latitude };
  });

  useEffect(() => {
    let alive = true;
    const listeners: google.maps.MapsEventListener[] = [];
    loadGoogleMaps()
      .then((maps) => {
        const field = searchBox.current?.querySelector("input");
        if (!alive || !mapBox.current || !field) return;
        const lat = NUMBER(latitude);
        const lng = NUMBER(longitude);
        const start = lat !== null && lng !== null ? { lat, lng } : center;
        const instance = new maps.Map(mapBox.current, {
          center: start,
          zoom: lat !== null ? 15 : 12,
          mapTypeControl: false,
          streetViewControl: true,
        });
        const pin = new maps.Marker({ map: instance, position: start, draggable: true });
        map.current = instance;
        marker.current = pin;
        const geocoder = new maps.Geocoder();

        const choose = (
          position: google.maps.LatLng,
          result?: google.maps.GeocoderResult | google.maps.places.PlaceResult,
        ) => {
          pin.setPosition(position);
          const finish = (
            r:
              | Pick<google.maps.GeocoderResult, "formatted_address" | "address_components">
              | google.maps.places.PlaceResult
              | undefined,
          ) =>
            handlers.current.onPick({
              address: r?.formatted_address ?? "",
              latitude: position.lat(),
              longitude: position.lng(),
              parts: parsePlace((r?.address_components as never) ?? []),
            });
          if (result?.address_components) return finish(result);
          void geocoder
            .geocode({ location: position })
            .then(({ results }) =>
              finish(
                results[0] && {
                  formatted_address: results[0].formatted_address,
                  // The first answer is often just a road or a plus code: read every part from all the answers,
                  // the most exact one first, so the city and area are found when any answer has them.
                  address_components: results.flatMap((r) => r.address_components),
                },
              ),
            )
            .catch(() => finish(undefined)); // no address there (sea, desert): the pin still moves
        };

        const search = new maps.places.Autocomplete(field, {
          fields: ["geometry", "formatted_address", "address_components"],
        });
        listeners.push(
          search.addListener("place_changed", () => {
            const place = search.getPlace();
            const location = place.geometry?.location;
            if (!location) return;
            instance.setCenter(location);
            instance.setZoom(15);
            choose(location, place);
          }),
          instance.addListener(
            "click",
            (e: google.maps.MapMouseEvent) => e.latLng && choose(e.latLng),
          ),
          pin.addListener("dragend", () => {
            const position = pin.getPosition();
            if (position) choose(position);
          }),
        );
        setStatus("ready");

        // A new store starts where the person is. Skipped if a position or address arrived in the meantime.
        if (useCurrentLocation && lat === null && "geolocation" in navigator) {
          navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
              const { value: typed, latitude: set } = handlers.current;
              if (!alive || typed.trim() !== "" || NUMBER(set) !== null) return;
              const here = new maps.LatLng(coords.latitude, coords.longitude);
              instance.setCenter(here);
              instance.setZoom(15);
              choose(here);
            },
            () => undefined, // refused or not available: the map stays where it started
            { timeout: 8000, maximumAge: 60_000 },
          );
        }
      })
      .catch(() => {
        if (!alive) return;
        setStatus("unavailable");
        handlers.current.onUnavailable?.();
      });
    return () => {
      alive = false;
      listeners.forEach((l) => l.remove());
    };
    // The map is made once; later position changes are applied by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A position set from outside (an existing store was loaded): move the pin and the map to it.
  useEffect(() => {
    const lat = NUMBER(latitude);
    const lng = NUMBER(longitude);
    if (status !== "ready" || lat === null || lng === null || !map.current || !marker.current)
      return;
    const current = marker.current.getPosition();
    if (current && current.lat() === lat && current.lng() === lng) return;
    marker.current.setPosition({ lat, lng });
    map.current.setCenter({ lat, lng });
  }, [latitude, longitude, status]);

  return (
    <div className="space-y-3">
      <div ref={searchBox} className="relative">
        <MapPin
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <Input
          id={id}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} // Enter chooses a suggestion, it must not submit
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="pl-9"
        />
      </div>
      {status === "unavailable" ? (
        <p
          role="status"
          className="rounded-md border border-border bg-surface-muted p-3 text-sm text-muted"
        >
          The map could not be loaded, so type the address and the map pin position below.
        </p>
      ) : (
        <div className="relative h-72 overflow-hidden rounded-md border border-border">
          <div ref={mapBox} className="size-full" aria-label="Map" />
          {status === "loading" && (
            <div className="absolute inset-0 grid place-items-center bg-surface-muted">
              <Spinner />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
