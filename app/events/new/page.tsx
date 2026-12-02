import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { NewEventForm } from "@/components/NewEventForm";

export const metadata: Metadata = { title: "Post an event" };

export default async function NewEvent() {
  await requireUser("/events/new");
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold">Post an event</h1>
      <p className="mt-1 text-ink-muted">Public events show to everyone. For private ones, people ask to join and only see the address once you accept them.</p>
      <NewEventForm />
    </div>
  );
}
