"use client";

import { useActionState } from "react";
import type { ConsoleFeature } from "../console-queries";
import { upsertFeatureAction } from "../console-actions";
import { initialFormState } from "@/features/console/form-state";
import {
  ConsoleField,
  FormMessage,
  consoleInputClass,
  consoleTextareaClass,
} from "@/features/console/components/console-field";

type Props = {
  craftId: string;
  feature?: ConsoleFeature;
};

export function FeatureForm({ craftId, feature }: Props) {
  const [state, formAction, pending] = useActionState(upsertFeatureAction, initialFormState);
  const prefix = feature?.id ?? "new";

  return (
    <form action={formAction} className="space-y-4 border border-ink/15 p-4">
      <input type="hidden" name="craftId" value={craftId} />
      <input type="hidden" name="featureId" value={feature?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <ConsoleField
          id={`feature-name-${prefix}`}
          label="Feature name"
          error={state.fieldErrors.name}
        >
          <input
            id={`feature-name-${prefix}`}
            name="name"
            required
            maxLength={120}
            defaultValue={feature?.name ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField
          id={`feature-slug-${prefix}`}
          label="Stable slug"
          hint="Lowercase words, separated by hyphens."
          error={state.fieldErrors.slug}
        >
          <input
            id={`feature-slug-${prefix}`}
            name="slug"
            required
            maxLength={80}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            defaultValue={feature?.slug ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <ConsoleField
        id={`feature-description-${prefix}`}
        label="What can be checked"
        error={state.fieldErrors.description}
      >
        <textarea
          id={`feature-description-${prefix}`}
          name="description"
          required
          maxLength={2000}
          defaultValue={feature?.description ?? ""}
          className={consoleTextareaClass}
        />
      </ConsoleField>

      <ConsoleField
        id={`feature-guidance-${prefix}`}
        label="Photograph guidance"
        error={state.fieldErrors.photoGuidance}
      >
        <input
          id={`feature-guidance-${prefix}`}
          name="photoGuidance"
          required
          maxLength={1000}
          defaultValue={feature?.photoGuidance ?? ""}
          className={consoleInputClass}
        />
      </ConsoleField>

      <div className="grid gap-4 sm:grid-cols-3">
        <ConsoleField
          id={`feature-weight-${prefix}`}
          label="Weight"
          error={state.fieldErrors.weight}
        >
          <input
            id={`feature-weight-${prefix}`}
            name="weight"
            type="number"
            step="0.01"
            min="0.01"
            max="9.99"
            defaultValue={feature?.weight ?? "1.00"}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField
          id={`feature-order-${prefix}`}
          label="Display order"
          error={state.fieldErrors.displayOrder}
        >
          <input
            id={`feature-order-${prefix}`}
            name="displayOrder"
            type="number"
            min="0"
            max="1000"
            defaultValue={feature?.displayOrder ?? 0}
            className={consoleInputClass}
          />
        </ConsoleField>
        <label className="flex items-center gap-2 pt-7 text-sm font-semibold">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={feature?.isActive ?? true}
            className="size-4 accent-vat"
          />
          Active
        </label>
      </div>

      <FormMessage error={state.error} message={state.message} />
      <button
        type="submit"
        disabled={pending}
        className="border border-ink/30 px-3 py-2 text-sm font-semibold hover:border-vat hover:text-vat disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Saving..." : feature ? "Save feature" : "Add feature"}
      </button>
    </form>
  );
}
