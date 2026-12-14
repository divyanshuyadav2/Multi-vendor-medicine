'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Search } from 'lucide-react';
import { controlClassName } from '@/components/ui/input';
import { cn } from '@/lib/cn';

/** Countries the store delivers to (Angular: componentRestrictions). */
const COUNTRIES = ['pa', 'in'];
const DEBOUNCE_MS = 250;

interface PlaceSearchProps {
  /** Called with the chosen prediction's place id. */
  onSelect: (placeId: string, description: string) => void;
  placeholder: string;
}

/**
 * Address autocomplete rendered inside our own dialog (Google's widget
 * renders its dropdown outside modals, where it can't be clicked).
 *
 * Uses the legacy AutocompleteService: Places API (New) isn't enabled on the
 * project's key yet. Switch to AutocompleteSuggestion once it is.
 */
export function PlaceSearch({ onSelect, placeholder }: PlaceSearchProps) {
  const places = useMapsLibrary('places');
  const service = useMemo(() => (places ? new places.AutocompleteService() : null), [places]);
  const [query, setQuery] = useState('');
  const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const sessionToken = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const listId = useId();

  useEffect(() => {
    const input = query.trim();
    if (!service || !places || input.length < 2) return;

    const timer = window.setTimeout(() => {
      sessionToken.current ??= new places.AutocompleteSessionToken();
      service.getPlacePredictions({ input, componentRestrictions: { country: COUNTRIES }, sessionToken: sessionToken.current }, (results) => {
        setPredictions(results ?? []);
        setActiveIndex(-1);
      });
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [query, service, places]);

  const visible = query.trim().length >= 2 ? predictions : [];

  const choose = (prediction: google.maps.places.AutocompletePrediction) => {
    setQuery(prediction.description);
    setPredictions([]);
    sessionToken.current = null;
    onSelect(prediction.place_id, prediction.description);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!visible.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((index) => (index + step + visible.length) % visible.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(visible[Math.max(activeIndex, 0)]);
    } else if (event.key === 'Escape') {
      // Keep Esc from closing the whole drawer while suggestions are open.
      event.preventDefault();
      setPredictions([]);
    }
  };

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500" aria-hidden />
      <input
        type="text"
        role="combobox"
        aria-label={placeholder}
        aria-autocomplete="list"
        aria-expanded={visible.length > 0}
        aria-controls={listId}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={query}
        disabled={!service}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={onKeyDown}
        className={cn(controlClassName, 'h-11 pl-9')}
      />
      {visible.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-auto rounded border border-line-soft bg-white py-1 shadow-lg"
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
                choose(prediction);
              }}
              className={cn('cursor-pointer px-3 py-2 text-sm', index === activeIndex ? 'bg-neutral-100' : 'hover:bg-neutral-50')}
            >
              <span className="font-medium">{prediction.structured_formatting.main_text}</span>{' '}
              <span className="text-neutral-500">{prediction.structured_formatting.secondary_text}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
