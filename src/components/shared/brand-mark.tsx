import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  size = 34,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[11px] bg-accent text-accent-ink shadow-[0_1px_0_rgba(255,255,255,0.25)_inset]",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none">
        <path
          d="M5.5 17.2h5.2l2.3-7.4 3.8 13.1 2.9-9.1 1.9 3.4h4.9"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
