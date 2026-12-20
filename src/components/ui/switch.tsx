"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className,
  id,
  ariaLabel,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  ariaLabel?: string;
}) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const labelId = `${switchId}-label`;
  const descId = `${switchId}-desc`;
  const control = (
    <button
      id={switchId}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-labelledby={label ? labelId : undefined}
      aria-describedby={description ? descId : undefined}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 disabled:opacity-45",
        checked ? "border-accent bg-accent" : "border-line-strong bg-surface-3",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "block size-5 rounded-full shadow-sm transition-transform duration-150",
          checked ? "translate-x-[22px] bg-accent-ink" : "translate-x-[3px] bg-ink/70",
        )}
      />
    </button>
  );

  if (!label && !description) return control;

  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        {label ? (
          <label htmlFor={switchId} id={labelId} className="block cursor-pointer text-sm font-medium text-ink">
            {label}
          </label>
        ) : null}
        {description ? (
          <p id={descId} className="mt-0.5 text-[13px] leading-relaxed text-muted">
            {description}
          </p>
        ) : null}
      </div>
      {control}
    </div>
  );
}
