import { cn } from "@/shared/utils/cn";
import { ALPHABET } from "./listParams";

/** Port of Angular `app-alphabetic-search` (All, A to Z). */
export function AlphabetFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (letter: string) => void;
}) {
  return (
    <div role="group" aria-label="Filter by first letter" className="flex flex-wrap gap-1">
      {ALPHABET.map((letter) => (
        <button
          key={letter}
          type="button"
          aria-pressed={letter === value}
          onClick={() => onChange(letter)}
          className={cn(
            "h-8 min-w-8 rounded-md px-2 text-xs font-medium transition-colors hover:bg-surface-muted",
            letter === value && "bg-primary text-primary-foreground hover:bg-primary",
          )}
        >
          {letter}
        </button>
      ))}
    </div>
  );
}
