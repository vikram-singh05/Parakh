import type { Metadata } from "next";
import { formatDate } from "@/features/crafts/format";
import { listAuditLog } from "@/features/specimens/queries";

export const metadata: Metadata = { title: "Audit log · Console" };

function readable(value: unknown): string {
  if (value === null || value === undefined) {
    return "No value recorded";
  }

  return JSON.stringify(value, null, 2);
}

export default async function AuditPage() {
  const entries = await listAuditLog();

  return (
    <div>
      <header className="border-b border-ink/15 pb-5">
        <p className="text-sm font-semibold text-vat">Administrators only</p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight">Audit log</h1>
        <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-ink/70">
          The latest 100 state changes and edits. A verification row is written in the same
          transaction as the specimen update; it cannot be separated from the record it describes.
        </p>
      </header>

      {entries.length === 0 ? (
        <p className="mt-8 border-y border-ink/15 py-5 text-sm text-ink/70">
          No audit entries yet. Create or verify a record to start the history.
        </p>
      ) : (
        <ol className="mt-6 divide-y divide-ink/15 border-y border-ink/15">
          {entries.map((entry) => (
            <li key={entry.id} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="font-serif text-lg">{entry.action}</p>
                <p className="text-xs tabular-nums text-ink/70">
                  {formatDate(entry.createdAt)} · {entry.createdAt.toISOString().slice(11, 19)} UTC
                </p>
              </div>
              <p className="mt-1 text-sm text-ink/65">
                {entry.actorName ?? "Deleted account"} · {entry.entityType} {entry.entityId}
              </p>
              <details className="mt-2 text-sm text-ink/70">
                <summary className="cursor-pointer underline decoration-ink/25 underline-offset-4 hover:text-vat">
                  Before and after
                </summary>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-2xs font-semibold text-ink/70">Before</p>
                    <pre className="mt-1 overflow-x-auto whitespace-pre-wrap border border-ink/10 bg-ink/5 p-3 text-xs leading-relaxed">
                      {readable(entry.before)}
                    </pre>
                  </div>
                  <div>
                    <p className="text-2xs font-semibold text-ink/70">After</p>
                    <pre className="mt-1 overflow-x-auto whitespace-pre-wrap border border-ink/10 bg-ink/5 p-3 text-xs leading-relaxed">
                      {readable(entry.after)}
                    </pre>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
