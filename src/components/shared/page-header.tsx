import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  kicker,
  title,
  description,
  actions,
  meta,
  className,
}: {
  kicker?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-5 pb-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8",
        className,
      )}
    >
      <div className="min-w-0 max-w-3xl">
        {kicker ? (
          <div className="mb-2 flex items-center gap-2 text-[13px] font-medium text-accent">
            {kicker}
          </div>
        ) : null}
        <h1 className="font-display text-[clamp(2rem,4.2vw,3.15rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-muted">{description}</p>
        ) : null}
        {meta ? <div className="mt-4 flex flex-wrap items-center gap-2">{meta}</div> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
