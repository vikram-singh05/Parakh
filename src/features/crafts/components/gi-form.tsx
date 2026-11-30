"use client";

import { useActionState } from "react";
import type { ConsoleGiRecord } from "../console-queries";
import { updateGiRecordAction } from "../console-actions";
import { initialFormState } from "@/features/console/form-state";
import {
  ConsoleField,
  FormMessage,
  consoleInputClass,
  consoleTextareaClass,
} from "@/features/console/components/console-field";

type Props = {
  craftId: string;
  gi: ConsoleGiRecord | null;
};

export function GiForm({ craftId, gi }: Props) {
  const [state, formAction, pending] = useActionState(updateGiRecordAction, initialFormState);

  return (
    <form action={formAction} className="mt-5 space-y-5">
      <input type="hidden" name="craftId" value={craftId} />
      <div className="grid gap-5 sm:grid-cols-2">
        <ConsoleField
          id="gi-number"
          label="Registration number"
          hint="Leave blank if you do not have the official record."
          error={state.fieldErrors.giNumber}
        >
          <input
            id="gi-number"
            name="giNumber"
            maxLength={120}
            defaultValue={gi?.giNumber ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField
          id="gi-year"
          label="Registration year"
          error={state.fieldErrors.registrationYear}
        >
          <input
            id="gi-year"
            name="registrationYear"
            type="number"
            min="1900"
            max="2100"
            defaultValue={gi?.registrationYear ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <ConsoleField id="gi-applicant" label="Applicant" error={state.fieldErrors.applicant}>
          <input
            id="gi-applicant"
            name="applicant"
            maxLength={300}
            defaultValue={gi?.applicant ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField id="gi-class" label="Goods class" error={state.fieldErrors.goodsClass}>
          <input
            id="gi-class"
            name="goodsClass"
            maxLength={200}
            defaultValue={gi?.goodsClass ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <ConsoleField id="gi-status" label="Record status" error={state.fieldErrors.status}>
          <input
            id="gi-status"
            name="status"
            maxLength={120}
            defaultValue={gi?.status ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
        <ConsoleField
          id="gi-source-title"
          label="Source title"
          error={state.fieldErrors.sourceTitle}
        >
          <input
            id="gi-source-title"
            name="sourceTitle"
            maxLength={300}
            defaultValue={gi?.sourceTitle ?? ""}
            className={consoleInputClass}
          />
        </ConsoleField>
      </div>

      <ConsoleField
        id="gi-source-url"
        label="Official source URL"
        hint="Required before the record can be verified."
        error={state.fieldErrors.sourceUrl}
      >
        <input
          id="gi-source-url"
          name="sourceUrl"
          type="url"
          defaultValue={gi?.sourceUrl ?? ""}
          className={consoleInputClass}
        />
      </ConsoleField>

      <ConsoleField id="gi-notes" label="Notes" error={state.fieldErrors.notes}>
        <textarea
          id="gi-notes"
          name="notes"
          maxLength={2000}
          defaultValue={gi?.notes ?? ""}
          className={consoleTextareaClass}
        />
      </ConsoleField>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Verification status
          <select
            name="verificationStatus"
            defaultValue={gi?.verificationStatus ?? "unverified"}
            className={consoleInputClass}
          >
            <option value="unverified">Unverified</option>
            <option value="verified">Verified against the source</option>
          </select>
        </label>
        <label className="flex items-center gap-2 pt-7 text-sm font-semibold">
          <input
            type="checkbox"
            name="isPublished"
            defaultChecked={gi?.isPublished ?? false}
            className="size-4 accent-vat"
          />
          Publish on the GI directory
        </label>
      </div>

      <FormMessage error={state.error} message={state.message} />
      <button
        type="submit"
        disabled={pending}
        className="bg-vat px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Saving..." : "Save GI record"}
      </button>
    </form>
  );
}
