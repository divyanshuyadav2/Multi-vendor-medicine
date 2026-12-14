import { cn } from "@/shared/utils/cn";

/**
 * Native checkbox with its label. Works with react-hook-form's `register`.
 *
 * A checkbox given a `checked` prop is controlled and must stay so: when the value is missing (a record without the
 * flag) it counts as unticked, instead of React switching it between controlled and uncontrolled and logging an error.
 */
export function Checkbox({
  label,
  className,
  ...props
}: { label: React.ReactNode } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const controlled = "checked" in props ? { checked: Boolean(props.checked) } : {};
  return (
    <label
      className={cn(
        "inline-flex cursor-pointer items-center gap-2",
        props.disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <input
        type="checkbox"
        className="size-4 rounded border-input accent-primary"
        {...props}
        {...controlled}
      />
      <span>{label}</span>
    </label>
  );
}
