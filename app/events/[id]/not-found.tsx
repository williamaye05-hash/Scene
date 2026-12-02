import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-2xl font-extrabold">This event doesn&rsquo;t exist</h1>
      <p className="mt-2 text-ink-muted">It may have been removed by the host.</p>
      <Link href="/" className="btn-primary mt-6">Find other events</Link>
    </div>
  );
}
