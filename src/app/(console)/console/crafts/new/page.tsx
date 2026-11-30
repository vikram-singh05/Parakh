import type { Metadata } from "next";
import Link from "next/link";
import { CraftCreateForm } from "@/features/crafts/components/craft-create-form";

export const metadata: Metadata = { title: "New craft · Console" };

export default function NewCraftPage() {
  return (
    <div className="max-w-3xl">
      <nav aria-label="Breadcrumb" className="text-sm text-ink/65">
        <Link
          href="/console/crafts"
          className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          Crafts
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">New</span>
      </nav>
      <h1 className="mt-6 font-serif text-4xl tracking-tight">New craft</h1>
      <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-ink/70">
        Add the craft tradition first. Features, reference specimens and the GI record are separate
        records that point back to this entry.
      </p>
      <CraftCreateForm />
    </div>
  );
}
