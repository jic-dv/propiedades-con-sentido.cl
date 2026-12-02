"use client";

import { useFormStatus } from "react-dom";
import { buttonClasses } from "@/shared/components/ui/button";

export default function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
}: {
  children: string;
  pendingLabel: string;
  variant?: "primary" | "danger" | "secondary";
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={buttonClasses(variant)}>
      {pending ? pendingLabel : children}
    </button>
  );
}
