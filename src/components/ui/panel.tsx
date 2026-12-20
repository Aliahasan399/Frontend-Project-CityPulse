import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface PanelProps {
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  ariaLabel?: string;
  as?: "section" | "div" | "article" | "aside";
  id?: string;
}

export function Panel({
  children,
  className,
  bodyClassName,
  title,
  description,
  action,
  ariaLabel,
  as: Tag = "section",
  id,
}: PanelProps) {
  const hasHeader = Boolean(title || description || action);
  return (
    <Tag
      id={id}
      aria-label={ariaLabel ?? (typeof title === "string" ? title : undefined)}
      className={cn("panel min-w-0", className)}
    >
      {hasHeader && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-1 sm:px-6 sm:pt-6">
          <div className="min-w-0">
            {title ? (
              <h2 className="font-display text-[17px] leading-tight font-semibold tracking-[-0.015em] text-ink sm:text-lg">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted">{description}</p>
            ) : null}
          </div>
          {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
        </header>
      )}
      <div className={cn(hasHeader ? "px-5 pt-3 pb-5 sm:px-6 sm:pb-6" : "p-5 sm:p-6", bodyClassName)}>
        {children}
      </div>
    </Tag>
  );
}
