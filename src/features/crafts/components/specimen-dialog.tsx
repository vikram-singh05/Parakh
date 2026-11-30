"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export function SpecimenDialog({
  children,
  closeHref,
  titleId,
}: {
  children: React.ReactNode;
  closeHref: string;
  titleId: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    const handleClose = () => router.push(closeHref);
    dialog.addEventListener("close", handleClose);

    return () => dialog.removeEventListener("close", handleClose);
  }, [closeHref, router]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl bg-transparent p-0 text-ink backdrop:bg-night/70"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          dialogRef.current?.close();
        }
      }}
    >
      <div className="max-h-[90vh] overflow-y-auto border border-ink/20 bg-paper p-5 sm:p-7">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 border border-ink/25 px-4 text-sm font-semibold hover:border-vat hover:text-vat"
          >
            Close
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </dialog>
  );
}
