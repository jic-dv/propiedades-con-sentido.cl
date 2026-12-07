import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-blue-text text-white shadow-[0_6px_16px_oklch(0.626_0.171_248.5/0.3)] hover:-translate-y-px hover:bg-accent hover:shadow-[0_10px_22px_oklch(0.46_0.14_248.5/0.32)]",
  secondary:
    "border border-line bg-white text-ink shadow-[0_1px_2px_oklch(0.27_0.08_248.5/0.05)] hover:border-brand-blue/40 hover:bg-surface-2",
  danger:
    "bg-danger text-white shadow-[0_6px_16px_oklch(0.45_0.16_25/0.25)] hover:-translate-y-px hover:brightness-110",
  ghost: "text-ink hover:bg-surface-2",
};

export function buttonClasses(variant: ButtonVariant = "primary", extra = "") {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-[background-color,box-shadow,transform,filter,border-color] duration-200 active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 ${VARIANTS[variant]} ${extra}`.trim();
}

export default function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}
