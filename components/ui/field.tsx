"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/format";

const control =
  "w-full h-[52px] rounded-[14px] border bg-card px-4 text-[16px] text-ink placeholder:text-ink-3 transition-[border-color,box-shadow] outline-none focus:border-primary focus:ring-4 focus:ring-primary/15";

type FieldShellProps = {
  label: string;
  id: string;
  optional?: boolean;
  helper?: ReactNode;
  error?: string;
  children: ReactNode;
};

export function FieldShell({ label, id, optional, helper, error, children }: FieldShellProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="flex items-baseline justify-between text-[14px] font-medium text-ink">
        <span>{label}</span>
        {optional && <span className="text-[12px] font-normal text-ink-2">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[13px] text-danger-ink">
          {error}
        </p>
      ) : helper ? (
        <p id={`${id}-help`} className="text-[13px] text-ink-2">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

type TextFieldProps = Omit<ComponentProps<"input">, "onChange"> & {
  label: string;
  optional?: boolean;
  helper?: ReactNode;
  error?: string;
  onValueChange: (v: string) => void;
};

export function TextField({ label, optional, helper, error, onValueChange, className, id: idProp, ...rest }: TextFieldProps) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell label={label} id={id} optional={optional} helper={helper} error={error}>
      <input
        id={id}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-error` : helper ? `${id}-help` : undefined}
        className={cn(control, error ? "border-danger" : "border-line-strong", className)}
        onChange={(e) => onValueChange(e.target.value)}
        {...rest}
      />
    </FieldShell>
  );
}

type SelectFieldProps = Omit<ComponentProps<"select">, "onChange"> & {
  label: string;
  optional?: boolean;
  helper?: ReactNode;
  error?: string;
  placeholder?: string;
  options: { value: string; label: string }[];
  onValueChange: (v: string) => void;
};

export function SelectField({ label, optional, helper, error, placeholder, options, onValueChange, className, id: idProp, ...rest }: SelectFieldProps) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell label={label} id={id} optional={optional} helper={helper} error={error}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : helper ? `${id}-help` : undefined}
          className={cn(control, "appearance-none pr-10", error ? "border-danger" : "border-line-strong", !rest.value && "text-ink-3", className)}
          onChange={(e) => onValueChange(e.target.value)}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value} className="text-ink">
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-ink-2" aria-hidden />
      </div>
    </FieldShell>
  );
}

/** Small native select for compact filters (period pickers etc). */
export function CompactSelect({
  label,
  value,
  options,
  onValueChange,
  className,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onValueChange: (v: string) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("relative inline-flex", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className="h-9 appearance-none rounded-full bg-primary-soft pl-3.5 pr-8 text-[13px] font-medium text-primary-pressed outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-primary-pressed" aria-hidden />
    </div>
  );
}
