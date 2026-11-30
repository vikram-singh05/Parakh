"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const angles = ["overall", "macro", "reverse", "border", "label"] as const;

type UploadResult = {
  error?: { message?: string };
};

export function ReferenceImageUploader({ specimenId }: { specimenId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<string | null>(null);

  function upload(form: HTMLFormElement) {
    const fileInput = form.elements.namedItem("file");
    if (!(fileInput instanceof HTMLInputElement) || !fileInput.files?.[0]) {
      setError("Choose a JPEG, PNG or WebP image.");
      return;
    }

    const file = fileInput.files[0];
    setLastFile(file.name);
    setError(null);
    setProgress(0);
    setIsUploading(true);

    const body = new FormData(form);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/v1/specimens/${specimenId}/images`);
    xhr.responseType = "json";
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        setProgress(Math.round((event.loaded / event.total) * 100));
      }
    });
    xhr.addEventListener("load", () => {
      setIsUploading(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        setProgress(100);
        form.reset();
        setLastFile(null);
        router.refresh();
        return;
      }

      const result = xhr.response as UploadResult | null;
      setError(`${file.name}: ${result?.error?.message ?? `upload failed (${xhr.status}).`}`);
    });
    xhr.addEventListener("error", () => {
      setIsUploading(false);
      setError(`${file.name}: the connection dropped before the upload finished.`);
    });
    xhr.send(body);
  }

  return (
    <form
      ref={formRef}
      className="mt-5 border border-ink/20 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        upload(event.currentTarget);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="image-file" className="block text-sm font-semibold">
            Image
          </label>
          <input
            id="image-file"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            className="mt-2 block w-full text-sm text-ink/75 file:mr-3 file:border-0 file:bg-vat file:px-3 file:py-2 file:text-sm file:font-semibold file:text-paper"
          />
          <p className="mt-1 text-xs leading-relaxed text-ink/70">
            JPEG, PNG or WebP, shortest edge 400 px, under 4 MB. EXIF is removed before storage.
          </p>
        </div>
        <div>
          <label htmlFor="image-angle" className="block text-sm font-semibold">
            Angle
          </label>
          <select
            id="image-angle"
            name="angle"
            defaultValue="overall"
            className="mt-2 w-full border border-ink/25 bg-surface px-3 py-2.5 text-base text-ink focus:border-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat"
          >
            {angles.map((angle) => (
              <option key={angle} value={angle}>
                {angle[0].toUpperCase() + angle.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="image-alt" className="block text-sm font-semibold">
          What the image shows
        </label>
        <input
          id="image-alt"
          name="altText"
          type="text"
          required
          minLength={10}
          maxLength={300}
          className="mt-2 w-full border border-ink/25 bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-vat focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat"
          placeholder="The reverse shows the float threads at the border"
        />
      </div>

      {isUploading ? (
        <div className="mt-4" aria-live="polite">
          <div className="flex justify-between text-sm text-ink/70">
            <span>Uploading {lastFile ?? "image"}...</span>
            <span className="tabular-nums">{progress}%</span>
          </div>
          <progress
            className="mt-2 h-2 w-full accent-vat"
            max={100}
            value={progress}
            aria-label="Image upload progress"
          />
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-4 border-l-2 border-madder pl-3 text-sm text-madder">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isUploading}
        className="mt-4 bg-vat px-4 py-2.5 text-sm font-semibold text-paper hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vat disabled:cursor-wait disabled:opacity-70"
      >
        {isUploading ? "Uploading..." : "Upload image"}
      </button>
      <p className="mt-3 text-xs leading-relaxed text-ink/70">
        The embedding is generated on the server after the image is normalised. The browser never
        sees the model key, and the private file path is not exposed.
      </p>
    </form>
  );
}
