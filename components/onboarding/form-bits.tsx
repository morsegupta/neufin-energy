"use client";

import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";

export function SampleFill({ onFill, label = "Use sample details" }: { onFill: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onFill}
      className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-[13px] font-medium text-primary-pressed hover:bg-[#dde9ff]"
    >
      <Sparkles className="size-3.5" aria-hidden />
      {label}
    </button>
  );
}

export function FormFooter({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mt-8 space-y-2">
      {children}
      {hint && <p className="text-center text-[13px] text-ink-2">{hint}</p>}
    </div>
  );
}

/** Focus the first invalid field after a blocked submit. */
export function focusFirstInvalid(form: HTMLFormElement | null) {
  const el = form?.querySelector<HTMLElement>("[aria-invalid='true']");
  el?.focus();
}
