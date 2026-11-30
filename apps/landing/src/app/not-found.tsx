import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-6 text-paper">
      <div className="w-full max-w-xl rounded-2xl border border-line bg-[#151c1f] p-10 text-center">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-jade">404 · Page not found</p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight">This page is not here.</h1>
        <p className="mt-4 text-sm leading-7 text-muted">The address may have changed, or the page may not be part of the current AiAN Studio site.</p>
        <Link href="/" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-jade px-5 py-3 text-sm font-semibold text-[#102019]">
          <ArrowLeft size={15}/> Back to AiAN Studio
        </Link>
      </div>
    </main>
  );
}
