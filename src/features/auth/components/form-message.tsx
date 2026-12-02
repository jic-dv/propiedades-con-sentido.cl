export default function FormMessage({ ok, message }: { ok: boolean; message?: string }) {
  if (!message) return null;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-md border px-3 py-2 text-sm ${
        ok ? "border-green-800 bg-green-50 text-green-900" : "border-red-800 bg-red-50 text-red-900"
      }`}
    >
      {message}
    </p>
  );
}
