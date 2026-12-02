import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return (
    <div className="mx-auto max-w-sm py-6">
      <h1 className="text-2xl font-extrabold">Sign in to Scene</h1>
      <p className="mt-1 text-sm text-ink-muted">You need an account to reserve spots, post videos, or host events.</p>
      <AuthForm next={safeNext} />
    </div>
  );
}
