"use client";

import { useActionState } from "react";
import { createCraftAction } from "../console-actions";
import { initialFormState } from "@/features/console/form-state";
import {
  ConsoleField,
  FormMessage,
  consoleInputClass,
  consoleTextareaClass,
} from "@/features/console/components/console-field";

export function CraftCreateForm() {
  const [state, formAction, pending] = useActionState(createCraftAction, initialFormState);

  return (
    <form action={formAction} className="mt-6 space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <ConsoleField id="new-craft-name" label="Name" error={state.fieldErrors.name}>
          <input
            id="new-craft-name"
            name="name"
            required
            maxLength={120}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField
          id="new-craft-slug"
          label="URL slug"
          hint="Lowercase words separated by hyphens. This becomes the public path."
          error={state.fieldErrors.slug}
        >
          <input
            id="new-craft-slug"
            name="slug"
            required
            maxLength={80}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <ConsoleField id="new-craft-category" label="Category" error={state.fieldErrors.category}>
          <input
            id="new-craft-category"
            name="category"
            required
            maxLength={80}
            className={consoleInputClass}
          />
        </ConsoleField>
        <div className="grid grid-cols-2 gap-4">
          <ConsoleField id="new-craft-state" label="State" error={state.fieldErrors.state}>
            <input id="new-craft-state" name="state" maxLength={80} className={consoleInputClass} />
          </ConsoleField>
          <ConsoleField id="new-craft-district" label="District" error={state.fieldErrors.district}>
            <input
              id="new-craft-district"
              name="district"
              maxLength={80}
              className={consoleInputClass}
            />
          </ConsoleField>
        </div>
      </div>

      <ConsoleField id="new-craft-summary" label="Short summary" error={state.fieldErrors.summary}>
        <textarea
          id="new-craft-summary"
          name="summary"
          required
          maxLength={300}
          className={consoleTextareaClass}
        />
      </ConsoleField>

      <ConsoleField
        id="new-craft-description"
        label="Full description"
        error={state.fieldErrors.description}
      >
        <textarea
          id="new-craft-description"
          name="description"
          required
          maxLength={3000}
          className={`${consoleTextareaClass} min-h-40`}
        />
      </ConsoleField>

      <FormMessage error={state.error} message={state.message} />
      <button
        type="submit"
        disabled={pending}
        className="bg-vat px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Creating..." : "Create craft"}
      </button>
      <p className="text-xs leading-relaxed text-ink/70">
        New craft text starts unverified. Add features and a GI record from its page before
        publishing anything.
      </p>
    </form>
  );
}
