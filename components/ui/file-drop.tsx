"use client";

import { FileText, Upload, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { ACCEPTED_TYPES, checkUploadFile, formatBytes } from "@/lib/upload";
import { cn } from "@/lib/utils/format";

export type PickedFile = { file: File; kind: "csv" | "document" };

/** Upload area with type/size checks, drag-and-drop and a clear selected-file state. */
export function FileDrop({ onPick, picked, onClear, label = "Upload a bill" }: { onPick: (f: PickedFile) => void; picked?: PickedFile | null; onClear?: () => void; label?: string }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  function take(file: File | undefined) {
    if (!file) return;
    const check = checkUploadFile(file);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    onPick({ file, kind: check.kind });
  }

  if (picked) {
    return (
      <div className="flex items-center gap-3 rounded-[20px] border border-line-strong bg-card p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
          <FileText className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-medium text-ink">{picked.file.name}</p>
          <p className="text-[12.5px] text-ink-2">
            {formatBytes(picked.file.size)} · uploaded
          </p>
        </div>
        {onClear && (
          <button type="button" onClick={onClear} className="rounded-full p-2 text-ink-2 hover:bg-surface" aria-label="Remove file">
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center rounded-[20px] border-2 border-dashed px-4 py-7 text-center transition-colors",
          over ? "border-primary bg-surface-blue" : "border-line-strong bg-card hover:border-primary/60",
        )}
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Upload className="size-5" aria-hidden />
        </span>
        <span className="mt-3 text-[15px] font-medium text-ink">{label}</span>
        <span className="mt-1 text-[12.5px] text-ink-2">PDF, PNG, JPG or CSV · up to 10 MB</span>
      </label>
      <input
        ref={input}
        id={id}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="sr-only"
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-danger-ink">
          {error}
        </p>
      )}
    </div>
  );
}
