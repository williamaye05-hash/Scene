"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function RequestActions({ eventId, userId }: { eventId: string; userId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  async function decide(status: "approved" | "declined") {
    setBusy(true); setError(null);
    const { error } = await createClient().from("reservations").update({ status }).eq("event_id", eventId).eq("user_id", userId);
    setBusy(false);
    if (error) return setError(error.message);
    router.refresh();
  }
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={() => decide("approved")}>Accept</button>
        <button type="button" className="btn-secondary btn-sm" disabled={busy} onClick={() => decide("declined")}>Decline</button>
      </div>
      {error && <p role="alert" className="text-xs text-live-700">{error}</p>}
    </div>
  );
}
