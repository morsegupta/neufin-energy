import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="text-[13px] font-medium text-primary-pressed">404</p>
      <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.02em] text-ink">Page not found</h1>
      <p className="mt-2 text-[15px] text-ink-2">That page doesn&apos;t exist in this demo.</p>
      <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-[16px] bg-primary px-5 text-[15px] font-medium text-white hover:bg-primary-pressed">
        Go to Neufin Energy
      </Link>
    </main>
  );
}
