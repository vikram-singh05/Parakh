"use client";

import { useActionState } from "react";
import type { ConsoleCraft } from "../console-queries";
import { updateCraftAction } from "../console-actions";
import { initialFormState } from "@/features/console/form-state";
import {
  ConsoleField,
  FormMessage,
  consoleInputClass,
  consoleTextareaClass,
} from "@/features/console/components/console-field";

export function CraftForm({ craft }: { craft: ConsoleCraft }) {
  const [state, formAction, pending] = useActionState(updateCraftAction, initialFormState);

  return (
    <form action={formAction} className="mt-5 space-y-5">
      <input type="hidden" name="id" value={craft.id} />
      <div className="grid gap-5 sm:grid-cols-2">
        <ConsoleField id="craft-name" label="Name" error={state.fieldErrors.name}>
          <input
            id="craft-name"
            name="name"
            required
            maxLength={120}
            defaultValue={craft.name}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField id="craft-category" label="Category" error={state.fieldErrors.category}>
          <input
            id="craft-category"
            name="category"
            required
            maxLength={80}
            defaultValue={craft.category}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <ConsoleField
        id="craft-summary"
        label="Short summary"
        hint="One or two sentences used on the craft register."
        error={state.fieldErrors.summary}
      >
        <textarea
          id="craft-summary"
          name="summary"
          required
          maxLength={300}
          defaultValue={craft.summary}
          className={consoleTextareaClass}
        />
      </ConsoleField>

      <ConsoleField
        id="craft-description"
        label="Full description"
        error={state.fieldErrors.description}
      >
        <textarea
          id="craft-description"
          name="description"
          required
          maxLength={3000}
          defaultValue={craft.description}
          className={`${consoleTextareaClass} min-h-40`}
        />
      </ConsoleField>

      <div className="grid gap-5 sm:grid-cols-2">
        <ConsoleField id="craft-state" label="State" error={state.fieldErrors.state}>
          <input
            id="craft-state"
            name="state"
            maxLength={80}
            defaultValue={craft.state ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField id="craft-district" label="District" error={state.fieldErrors.district}>
          <input
            id="craft-district"
            name="district"
            maxLength={80}
            defaultValue={craft.district ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <FormMessage error={state.error} message={state.message} />
      <button
        type="submit"
        disabled={pending}
        className="bg-vat px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Saving..." : "Save craft details"}
      </button>
    </form>
  );
}
