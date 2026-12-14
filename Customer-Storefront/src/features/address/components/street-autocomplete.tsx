'use client';

import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { cn } from '@/lib/cn';

/** Angular: componentRestrictions { country: ['pa', 'in'] }, types ['address']. */
const COUNTRIES = ['pa', 'in'];
const DEBOUNCE_MS = 250;

interface StreetAutocompleteProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'onSelect'> {
  value: string;
  onChange: (value: string) => void;
  /** Called with the geocoded place and the prediction's main text. */
  onPlace: (result: google.maps.GeocoderResult, mainText: string) => void;
}

/**
 * The street field with Google address suggestions. Our own listbox instead of
 * Google's widget, whose dropdown can't be clicked inside a modal <dialog>.
 * Without the Maps API (no key) it's a plain input.
 */
export function StreetAutocomplete({ value, onChange, onPlace, className, onKeyDown, onBlur, ...props }: StreetAutocompleteProps) {
  const places = useMapsLibrary('places');
  const geocoding = useMapsLibrary('geocoding');
  const service = useMemo(() => (places ? new places.AutocompleteService() : null), [places]);
  const geocoder = useMemo(() => (geocoding ? new geocoding.Geocoder() : null), [geocoding]);
  const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [open, setOpen] = useState(false);
  const sessionToken = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const listId = useId();

  useEffect(() => {
    const input = value.trim();
    if (!open || !service || !places || input.length < 2) return;
    const timer = window.setTimeout(() => {
      sessionToken.current ??= new places.AutocompleteSessionToken();
      service.getPlacePredictions(
        {
          input,
          types: ['address'],
          componentRestrictions: { country: COUNTRIES },
          sessionToken: sessionToken.current,
        },
        (results) => {
          setPredictions(results ?? []);
          setActiveIndex(-1);
        },
      );
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [value, open, service, places]);

  const visible = open && value.trim().length >= 2 ? predictions : [];

  const choose = async (prediction: google.maps.places.AutocompletePrediction) => {
    setOpen(false);
    setPredictions([]);
    sessionToken.current = null;
    const mainText = prediction.structured_formatting.main_text;
    onChange(mainText);
    if (!geocoder) return;
    try {
      const { results } = await geocoder.geocode({
        placeId: prediction.place_id,
      });
      if (results[0]) onPlace(results[0], mainText);
    } catch {
      // Keep the typed text; the user can fill the rest by hand.
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (!visible.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((index) => (index + step + visible.length) % visible.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      void choose(visible[Math.max(activeIndex, 0)]);
    } else if (event.key === 'Escape') {
      // Keep Esc from closing the dialog while suggestions are open.
      event.preventDefault();
      setOpen(false);
    }
  };

  return (
    <>
      <input
        {...props}
        type="text"
        role={service ? 'combobox' : undefined}
        aria-autocomplete={service ? 'list' : undefined}
        aria-expanded={service ? visible.length > 0 : undefined}
        aria-controls={service ? listId : undefined}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
        onBlur={(event) => {
          setOpen(false);
          onBlur?.(event);
        }}
        onKeyDown={handleKeyDown}
        className={className}
      />
      {visible.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          // Angular: .pac-container anchored under the field.
          className="absolute inset-x-0 top-full z-20 mt-0.5 max-h-64 overflow-auto rounded border border-[#d4d5d9] bg-white py-1 shadow-[0_4px_16px_rgba(0,0,0,0.12)]"
        >
          {visible.map((prediction, index) => (
            <li
              key={prediction.place_id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              // mousedown keeps focus in the input until the choice is made
              onMouseDown={(event) => {
                event.preventDefault();
                void choose(prediction);
              }}
              className={cn('cursor-pointer px-3 py-2 text-[13px] leading-5 text-[#282c3f]', index === activeIndex ? 'bg-neutral-100' : 'hover:bg-neutral-50')}
            >
              <span className="font-medium">{prediction.structured_formatting.main_text}</span>{' '}
              <span className="text-neutral-500">{prediction.structured_formatting.secondary_text}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
