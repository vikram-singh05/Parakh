import Link from "next/link";
import { BrandMark } from "@/features/site/components/brand-mark";
import { ThemeToggle } from "@/features/site/components/theme-toggle";
import { requireRole } from "@/server/auth/require-role";

export const dynamic = "force-dynamic";

const navItems = [
  { href: "/console", label: "Overview" },
  { href: "/console/crafts", label: "Crafts" },
  { href: "/console/gi", label: "GI records" },
  { href: "/console/specimens", label: "Specimens" },
  { href: "/console/reviews", label: "Reviews" },
];

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("curator", "admin");

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#console-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-3 focus:py-2 focus:text-sm focus:font-semibold"
      >
        Skip to console content
      </a>
      <header className="border-b border-ink/20">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
            <Link
              href="/console"
              className="flex items-center gap-2.5 font-serif text-2xl tracking-tight hover:text-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-vat"
            >
              <BrandMark className="size-6" />
              Parakh console
            </Link>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/70">
              {session.user.name} · {session.user.role}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <nav aria-label="Console" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="underline decoration-ink/20 underline-offset-4 hover:text-vat"
                >
                  {item.label}
                </Link>
              ))}
              {session.user.role === "admin" ? (
                <Link
                  href="/console/audit"
                  className="underline decoration-ink/20 underline-offset-4 hover:text-vat"
                >
                  Audit log
                </Link>
              ) : null}
              <Link
                href="/"
                className="underline decoration-ink/20 underline-offset-4 hover:text-vat"
              >
                Public site
              </Link>
              <Link
                href="/account"
                className="underline decoration-ink/20 underline-offset-4 hover:text-vat"
              >
                Account
              </Link>
            </nav>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="console-main" className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        {children}
      </main>
    </div>
  );
}
