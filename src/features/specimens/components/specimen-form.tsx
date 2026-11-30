"use client";

import { useActionState } from "react";
import { createSpecimenAction, updateSpecimenAction } from "../actions";
import type { SpecimenCraftOption } from "../queries";
import type { SpecimenFormRecord } from "../schema";
import { initialFormState } from "@/features/console/form-state";
import {
  ConsoleField,
  FormMessage,
  consoleInputClass,
  consoleTextareaClass,
} from "@/features/console/components/console-field";

const sourceTypes = [
  ["own_photo", "Own photograph"],
  ["museum_open_access", "Museum open access"],
  ["wikimedia", "Wikimedia Commons"],
  ["written_permission", "Written permission"],
] as const;

type Props = {
  crafts: SpecimenCraftOption[];
  specimen?: SpecimenFormRecord;
};

export function SpecimenForm({ crafts, specimen }: Props) {
  const isEdit = Boolean(specimen);
  const [state, formAction, pending] = useActionState(
    isEdit ? updateSpecimenAction : createSpecimenAction,
    initialFormState,
  );
  return (
    <form action={formAction} className="mt-5 space-y-5">
      {specimen ? (
        <>
          <input type="hidden" name="id" value={specimen.id} />
          <input type="hidden" name="craftId" value={specimen.craftId} />
        </>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        {specimen ? (
          <div>
            <p className="text-sm font-semibold">Craft</p>
            <p className="mt-2 border border-ink/15 bg-ink/5 px-3 py-2.5 text-base text-ink/70">
              {specimen.craftName}
            </p>
            <p className="mt-1 text-xs text-ink/70">The craft is fixed after creation.</p>
          </div>
        ) : (
          <ConsoleField id="specimen-craft" label="Craft" error={state.fieldErrors.craftId}>
            <select
              id="specimen-craft"
              name="craftId"
              required
              defaultValue=""
              className={consoleInputClass}
            >
              <option value="" disabled>
                Choose a craft
              </option>
              {crafts.map((craft) => (
                <option key={craft.id} value={craft.id}>
                  {craft.name}
                </option>
              ))}
            </select>
          </ConsoleField>
        )}
        <ConsoleField id="specimen-title" label="Title" error={state.fieldErrors.title}>
          <input
            id="specimen-title"
            name="title"
            required
            maxLength={200}
            defaultValue={specimen?.title ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <ConsoleField
        id="specimen-description"
        label="Description"
        hint="What a viewer needs to know about the object and its visible condition."
        error={state.fieldErrors.description}
      >
        <textarea
          id="specimen-description"
          name="description"
          required
          maxLength={3000}
          defaultValue={specimen?.description ?? ""}
          className={consoleTextareaClass}
        />
      </ConsoleField>

      <div className="grid gap-5 sm:grid-cols-3">
        <ConsoleField id="specimen-maker" label="Maker" error={state.fieldErrors.maker}>
          <input
            id="specimen-maker"
            name="maker"
            maxLength={200}
            defaultValue={specimen?.maker ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField id="specimen-workshop" label="Workshop" error={state.fieldErrors.workshop}>
          <input
            id="specimen-workshop"
            name="workshop"
            maxLength={200}
            defaultValue={specimen?.workshop ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField id="specimen-place" label="Place" error={state.fieldErrors.place}>
          <input
            id="specimen-place"
            name="place"
            maxLength={200}
            defaultValue={specimen?.place ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <div className="grid gap-5 sm:grid-cols-4">
        <ConsoleField id="specimen-period" label="Period" error={state.fieldErrors.period}>
          <input
            id="specimen-period"
            name="period"
            maxLength={200}
            defaultValue={specimen?.period ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField id="specimen-materials" label="Materials" error={state.fieldErrors.materials}>
          <input
            id="specimen-materials"
            name="materials"
            maxLength={300}
            defaultValue={specimen?.materials ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField id="specimen-technique" label="Technique" error={state.fieldErrors.technique}>
          <input
            id="specimen-technique"
            name="technique"
            maxLength={300}
            defaultValue={specimen?.technique ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField
          id="specimen-dimensions"
          label="Dimensions"
          error={state.fieldErrors.dimensions}
        >
          <input
            id="specimen-dimensions"
            name="dimensions"
            maxLength={200}
            defaultValue={specimen?.dimensions ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <ConsoleField
        id="specimen-provenance"
        label="Provenance note"
        hint="Where the object came from, who owns it and what the source actually says."
        error={state.fieldErrors.provenanceNote}
      >
        <textarea
          id="specimen-provenance"
          name="provenanceNote"
          required
          maxLength={3000}
          defaultValue={specimen?.provenanceNote ?? ""}
          className={consoleTextareaClass}
        />
      </ConsoleField>

      <div className="grid gap-5 sm:grid-cols-2">
        <ConsoleField
          id="specimen-source-type"
          label="Source type"
          error={state.fieldErrors.sourceType}
        >
          <select
            id="specimen-source-type"
            name="sourceType"
            defaultValue={specimen?.sourceType ?? "own_photo"}
            className={consoleInputClass}
          >
            {sourceTypes.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </ConsoleField>
        <ConsoleField
          id="specimen-source-url"
          label="Source URL"
          hint="Optional for an own photograph, required for a licensed record."
          error={state.fieldErrors.sourceUrl}
        >
          <input
            id="specimen-source-url"
            name="sourceUrl"
            type="url"
            defaultValue={specimen?.sourceUrl ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <ConsoleField id="specimen-licence" label="Licence" error={state.fieldErrors.licence}>
          <input
            id="specimen-licence"
            name="licence"
            required
            maxLength={200}
            defaultValue={specimen?.licence ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField
          id="specimen-licence-url"
          label="Licence URL"
          error={state.fieldErrors.licenceUrl}
        >
          <input
            id="specimen-licence-url"
            name="licenceUrl"
            type="url"
            defaultValue={specimen?.licenceUrl ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <ConsoleField
        id="specimen-credit"
        label="Credit line"
        hint="The exact wording required by the source or photographer."
        error={state.fieldErrors.creditLine}
      >
        <input
          id="specimen-credit"
          name="creditLine"
          required
          maxLength={500}
          defaultValue={specimen?.creditLine ?? ""}
          className={consoleInputClass}
        />
      </ConsoleField>

      <FormMessage error={state.error} message={state.message} />
      <button
        type="submit"
        disabled={pending}
        className="bg-vat px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Saving..." : isEdit ? "Save specimen details" : "Create draft specimen"}
      </button>
      <p className="text-xs leading-relaxed text-ink/70">
        A new specimen starts as a draft. Verification is a separate action and needs a second
        curator or an administrator.
      </p>
    </form>
  );
}
