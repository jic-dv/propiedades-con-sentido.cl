import type { Metadata } from "next";
import { Suspense } from "react";
import { requireActiveUser } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Panel" };

async function Greeting() {
  const user = await requireActiveUser();
  return <h1 className="text-2xl font-semibold">Hola, {user.firstName}</h1>;
}

export default function Page() {
  return (
    <main className="flex-1 px-4 py-8">
      <Suspense fallback={<div className="h-8" aria-hidden />}>
        <Greeting />
      </Suspense>
      <p className="mt-2 text-neutral-700">El panel se construye en los siguientes pasos.</p>
    </main>
  );
}
