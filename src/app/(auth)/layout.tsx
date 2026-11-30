import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-paper px-6 py-10 text-ink sm:px-10 sm:py-14">
      <div className="mx-auto max-w-md">
        <Link
          href="/"
          className="text-sm font-semibold text-ink transition-colors hover:text-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vat"
        >
          Parakh
        </Link>
        {children}
      </div>
    </main>
  );
}
