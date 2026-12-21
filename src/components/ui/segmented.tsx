"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  title?: string;
}

export function SegmentedControl<T extends string>({
  name,
  options,
  value,
  onChange,
  ariaLabel,
  size = "md",
  className,
}: {
  name: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const groupName = `${name}-${useId()}`;
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-line bg-surface-2 p-1",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <label
            key={option.value}
            title={option.title}
            className={cn(
              "relative inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors duration-150 select-none",
              size === "sm" ? "h-7 px-2.5 text-xs" : "h-9 px-3 text-[13px]",
              option.disabled && "cursor-not-allowed opacity-40",
              active
                ? "bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                : "text-muted hover:text-ink",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
            )}
          >
            <input
              type="radio"
              name={groupName}
              value={option.value}
              checked={active}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
            {option.icon ? <span aria-hidden="true" className="inline-flex">{option.icon}</span> : null}
            {option.label}
            {active ? <span className="sr-only"> (selected)</span> : null}
          </label>
        );
      })}
    </div>
  );
}
