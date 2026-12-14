import { Check } from "lucide-react";
import { cn } from "@/shared/utils/cn";

/**
 * Step indicator for multi-step forms (replaces the `angular-archwizard` header, the "large empty symbols" layout):
 * big numbered circles in a row, joined by a line, with the step name under each. The step being edited is blue,
 * the finished ones green and the ones still to do grey. It only shows progress and lets the user go back to earlier
 * steps; the form logic stays in the form.
 */
export function Stepper({
  steps,
  current,
  errorSteps = [],
  onStepClick,
}: {
  steps: string[];
  /** Zero-based index of the step being edited. */
  current: number;
  /** Steps whose form has errors (Angular jumped back to them on a failed submit). */
  errorSteps?: number[];
  /** Called when an earlier or errored step is clicked. */
  onStepClick?: (index: number) => void;
}) {
  return (
    <ol className="flex w-full items-start">
      {steps.map((label, i) => {
        const state = errorSteps.includes(i)
          ? "error"
          : i < current
            ? "done"
            : i === current
              ? "current"
              : "todo";
        const clickable = onStepClick && (i < current || state === "error");
        const content = (
          <>
            <span
              className={cn(
                "relative z-10 flex size-12 items-center justify-center rounded-full border-2 bg-surface text-lg font-medium transition-colors",
                state === "done" && "border-success text-success",
                state === "current" && "border-primary text-primary",
                state === "error" && "border-danger text-danger",
                state === "todo" && "border-border text-muted",
              )}
            >
              {state === "done" ? <Check className="size-6" aria-hidden /> : i + 1}
            </span>
            <span
              className={cn(
                "mt-2 text-sm font-semibold uppercase tracking-wide",
                state === "current" ? "text-heading" : "text-muted",
              )}
            >
              {label}
            </span>
          </>
        );
        return (
          <li
            key={label}
            aria-current={state === "current" ? "step" : undefined}
            className="relative flex flex-1 flex-col items-center text-center"
          >
            {/* the line from the circle before this one: green once this step is reached */}
            {i > 0 && (
              <span
                aria-hidden
                className={cn(
                  "absolute right-1/2 top-6 h-0.5 w-full -translate-y-1/2",
                  i <= current ? "bg-success" : "bg-border",
                )}
              />
            )}
            {clickable ? (
              <button
                type="button"
                onClick={() => onStepClick(i)}
                className="relative flex flex-col items-center rounded-md px-2 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-ring"
              >
                {content}
                {state === "error" && <span className="sr-only">has errors</span>}
              </button>
            ) : (
              <div className="relative flex flex-col items-center px-2">{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
