"use client";

import { useFormStatus } from "react-dom";
import { buttonClasses } from "@/shared/components/ui/button";

export default function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  fullWidth = false,
}: {
  children: string;
  pendingLabel: string;
  variant?: "primary" | "danger" | "secondary";
  fullWidth?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={buttonClasses(variant, fullWidth ? "w-full" : "")}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
