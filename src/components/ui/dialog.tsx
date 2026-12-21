"use client";

import { useEffect, useRef, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Radix restores focus only when a Dialog.Trigger is used; these dialogs are controlled externally. */
function useRestoreFocus(open: boolean) {
  const restoreRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true;
      restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = restoreRef.current;
      restoreRef.current = null;
      if (target && document.contains(target)) {
        requestAnimationFrame(() => target.focus({ preventScroll: true }));
      }
    }
  }, [open]);
}

function DialogFrame({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  hideHeader = false,
  overlayClassName,
  closeLabel = "Close dialog",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  hideHeader?: boolean;
  overlayClassName?: string;
  closeLabel?: string;
}) {
  useRestoreFocus(open);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={cn("cp-overlay fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]", overlayClassName)} />
        <DialogPrimitive.Content
          className={cn(
            "cp-dialog fixed top-1/2 left-1/2 z-50 flex max-h-[88dvh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[22px] border border-line-strong bg-surface text-ink shadow-[var(--shadow-2)]",
            className,
          )}
        >
          {hideHeader ? (
            <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          ) : (
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-lg leading-tight font-semibold tracking-[-0.015em]">
                  {title}
                </DialogPrimitive.Title>
                {description ? (
                  <DialogPrimitive.Description className="mt-1 text-[13px] leading-relaxed text-muted">
                    {description}
                  </DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
                )}
              </div>
              <DialogPrimitive.Close
                aria-label={closeLabel}
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </DialogPrimitive.Close>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  closeLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  closeLabel?: string;
}) {
  return (
    <DialogFrame
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      className={className}
      closeLabel={closeLabel}
    >
      <div className="p-5 sm:p-6">{children}</div>
    </DialogFrame>
  );
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  side = "right",
  className,
  hideHeader = false,
  closeLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  side?: "left" | "right" | "bottom";
  className?: string;
  hideHeader?: boolean;
  closeLabel?: string;
}) {
  useRestoreFocus(open);
  const sideClasses = {
    left: "cp-sheet-left inset-y-0 left-0 h-dvh w-[min(86vw,340px)] border-r",
    right: "cp-sheet-right inset-y-0 right-0 h-dvh w-[min(92vw,440px)] border-l",
    bottom:
      "cp-sheet-bottom inset-x-0 bottom-0 max-h-[86dvh] w-full rounded-t-[22px] border-t",
  } as const;
  const dialogClasses = cn(
    "fixed z-50 flex flex-col overflow-hidden border-line-strong bg-surface text-ink shadow-[var(--shadow-2)]",
    sideClasses[side],
    className,
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="cp-overlay fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className={dialogClasses}>
          {hideHeader ? (
            <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          ) : (
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-lg leading-tight font-semibold">
                  {title}
                </DialogPrimitive.Title>
                {description ? (
                  <DialogPrimitive.Description className="mt-1 text-[13px] leading-relaxed text-muted">
                    {description}
                  </DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
                )}
              </div>
              <DialogPrimitive.Close
                aria-label={closeLabel ?? "Close panel"}
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </DialogPrimitive.Close>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export const DialogClose = DialogPrimitive.Close;
