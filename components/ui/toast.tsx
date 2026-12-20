"use client";

import { CheckCircle2, Info, XCircle } from "lucide-react";
import { create } from "zustand";
import { cn } from "@/lib/utils/format";

type Toast = { id: number; message: string; tone: "success" | "info" | "danger" };
type ToastStore = { toasts: Toast[]; push: (t: Omit<Toast, "id">) => void; dismiss: (id: number) => void };

let counter = 0;
const useToasts = create<ToastStore>((set, get) => ({
  toasts: [],
  push: (t) => {
    const id = ++counter;
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] });
    setTimeout(() => get().dismiss(id), 3200);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
}));

export function toast(message: string, tone: Toast["tone"] = "success") {
  useToasts.getState().push({ message, tone });
}

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 top-[max(12px,env(safe-area-inset-top))] z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => {
        const Icon = t.tone === "success" ? CheckCircle2 : t.tone === "danger" ? XCircle : Info;
        return (
          <div
            key={t.id}
            className="animate-fade-up pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-full bg-ink px-4 py-2.5 text-[14px] text-white shadow-[var(--shadow-float)]"
          >
            <Icon className={cn("size-4 shrink-0", t.tone === "success" ? "text-[#6be0a6]" : t.tone === "danger" ? "text-[#ff9ca1]" : "text-[#9cc0ff]")} aria-hidden />
            {t.message}
          </div>
        );
      })}
    </div>
  );
}
