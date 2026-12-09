"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function ActionButton({ url, label }: { url: string; label: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await fetch(url, { method: "POST" });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) setError(data.error ?? "That did not work.");
            else router.refresh();
          })
        }
        className="btn btn-primary"
      >
        {pending ? "Working…" : label}
      </button>
      {error && <p role="alert" className="text-sm text-red">{error}</p>}
    </div>
  );
}
