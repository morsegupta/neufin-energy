"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils/format";

/**
 * Accessible modal built on the native <dialog> element (focus trap, Esc to
 * close and inert background come from the browser). Renders as a bottom
 * sheet on small screens and a centred card on larger ones.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="dialog-title"
      className={cn(
        "m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[28px] bg-card p-0 text-ink shadow-[var(--shadow-float)] sm:m-auto sm:rounded-[28px]",
        wide ? "sm:max-w-2xl" : "sm:max-w-md",
        className,
      )}
    >
      {open && (
        <div className="p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 id="dialog-title" className="text-lg font-semibold">
                {title}
              </h2>
              {description && <div className="mt-1 text-[14px] text-ink-2">{description}</div>}
            </div>
            <button type="button" onClick={onClose} className="no-print -mr-1 -mt-1 rounded-full p-2 text-ink-2 hover:bg-surface" aria-label="Close">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {children}
          {footer && <div className="no-print mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
