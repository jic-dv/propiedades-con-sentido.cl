export default function FormMessage({ ok, message }: { ok: boolean; message?: string }) {
  if (!message) return null;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-md border px-3 py-2 text-sm ${
        ok ? "border-ok bg-ok-soft text-ok" : "border-danger bg-danger-soft text-danger"
      }`}
    >
      {message}
    </p>
  );
}
