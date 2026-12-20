"use client";

import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/format";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "soft";
type Size = "lg" | "md" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 font-medium select-none transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.99] disabled:cursor-not-allowed disabled:active:scale-100 whitespace-nowrap";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-pressed active:bg-primary-pressed disabled:bg-[#b9cff8] disabled:text-white/90",
  secondary: "bg-card text-ink border border-line-strong hover:bg-surface disabled:text-ink-3",
  soft: "bg-primary-soft text-primary-pressed hover:bg-[#dde9ff] disabled:text-ink-3",
  ghost: "bg-transparent text-primary-pressed hover:bg-primary-soft disabled:text-ink-3",
  danger: "bg-danger-soft text-danger-ink hover:bg-[#fbdfe1] disabled:text-ink-3",
};

const sizes: Record<Size, string> = {
  lg: "h-[52px] px-5 text-[15px] rounded-[16px]",
  md: "h-11 px-4 text-sm rounded-[14px]",
  sm: "h-9 px-3 text-[13px] rounded-[12px]",
};

type CommonProps = { variant?: Variant; size?: Size; block?: boolean; icon?: ReactNode; trailingIcon?: ReactNode };

export function Button({
  variant = "primary",
  size = "lg",
  block,
  loading,
  icon,
  trailingIcon,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ComponentProps<"button"> & CommonProps & { loading?: boolean }) {
  return (
    <button
      type={type}
      className={cn(base, variants[variant], sizes[size], block && "w-full", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
      {!loading && trailingIcon}
    </button>
  );
}

export function LinkButton({
  variant = "primary",
  size = "lg",
  block,
  icon,
  trailingIcon,
  className,
  children,
  ...rest
}: ComponentProps<typeof Link> & CommonProps) {
  return (
    <Link className={cn(base, variants[variant], sizes[size], block && "w-full", className)} {...rest}>
      {icon}
      {children}
      {trailingIcon}
    </Link>
  );
}

export function IconButton({ label, className, children, ...rest }: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full bg-card text-ink shadow-[var(--shadow-card)] transition-colors hover:bg-surface",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
