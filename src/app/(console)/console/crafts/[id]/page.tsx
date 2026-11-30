import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCraftForConsole } from "@/features/crafts/console-queries";
import { CraftForm } from "@/features/crafts/components/craft-form";
import { FeatureForm } from "@/features/crafts/components/feature-form";
import { GiForm } from "@/features/crafts/components/gi-form";
import { CraftVerificationForm } from "@/features/crafts/components/craft-verification-form";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const craft = await getCraftForConsole(id);
  return { title: craft ? `${craft.name} · Console` : "Craft not found" };
}

export default async function ConsoleCraftPage({ params }: Props) {
  const { id } = await params;
  const craft = await getCraftForConsole(id);

  if (!craft) {
    notFound();
  }

  return (
    <div>
      <nav aria-label="Breadcrumb" className="text-sm text-ink/65">
        <Link
          href="/console/crafts"
          className="underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          Crafts
        </Link>{" "}
        <span aria-hidden="true">/</span> <span aria-current="page">{craft.name}</span>
      </nav>

      <header className="mt-6 flex flex-wrap items-baseline justify-between gap-4 border-b border-ink/15 pb-5">
        <div>
          <p className="text-sm font-semibold text-vat">{craft.category}</p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight">{craft.name}</h1>
        </div>
        <Link
          href={`/crafts/${craft.slug}`}
          className="text-sm underline decoration-ink/25 underline-offset-4 hover:text-vat"
        >
          Open public page
        </Link>
      </header>

      <div className="grid gap-9 py-7 lg:grid-cols-12">
        <section className="lg:col-span-7" aria-labelledby="craft-details">
          <h2 id="craft-details" className="font-serif text-2xl">
            Craft text
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/65">
            The public craft page reads this record. Marking the text verified is a separate,
            audited decision.
          </p>
          <div className="mt-4 border-y border-ink/15 py-4">
            <CraftVerificationForm craftId={craft.id} status={craft.verificationStatus} />
          </div>
          <CraftForm craft={craft} />
        </section>

        <section id="gi" className="lg:col-span-5" aria-labelledby="gi-record">
          <h2 id="gi-record" className="font-serif text-2xl">
            GI record
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/65">
            Leave fields blank when the official source does not state them. A verified record
            cannot be saved without a source URL.
          </p>
          <GiForm craftId={craft.id} gi={craft.gi} />
        </section>
      </div>

      <section aria-labelledby="craft-features" className="border-t border-ink/15 pt-7">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 id="craft-features" className="font-serif text-2xl">
              Features
            </h2>
            <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-ink/65">
              Each feature is a visible check with its own photograph guidance. Inactive features
              stay in the audit history but are not shown publicly.
            </p>
          </div>
          <p className="text-sm tabular-nums text-ink/70">{craft.features.length} total</p>
        </div>

        <ul className="mt-5 space-y-4">
          {craft.features.map((feature) => (
            <li key={feature.id}>
              <FeatureForm craftId={craft.id} feature={feature} />
            </li>
          ))}
        </ul>

        <div className="mt-6">
          <h3 className="font-serif text-xl">Add a feature</h3>
          <div className="mt-3">
            <FeatureForm craftId={craft.id} />
          </div>
        </div>
      </section>
    </div>
  );
}
