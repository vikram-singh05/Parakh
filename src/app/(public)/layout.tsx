import { PublicFooter } from "@/features/site/components/public-footer";
import { PublicHeader } from "@/features/site/components/public-header";
import { PwaRegister } from "@/features/site/components/pwa-register";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-vat focus:px-4 focus:py-3 focus:text-paper print:hidden"
      >
        Skip to content
      </a>
      <PublicHeader />
      <main id="main-content">{children}</main>
      <PublicFooter />
      <PwaRegister />
    </>
  );
}
