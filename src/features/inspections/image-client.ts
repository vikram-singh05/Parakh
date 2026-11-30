const MAX_EDGE = 1600;
const TARGET_BYTES = 850_000;
const START_QUALITY = 0.8;

export type CompressedImage = {
  blob: Blob;
  width: number;
  height: number;
};

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The photograph could not be read."));
    };
    image.src = url;
  });
}

/**
 * The browser reduces the long edge and quality before upload. The server
 * still validates the bytes and removes metadata; this is a bandwidth step,
 * not a trust boundary.
 */
export async function compressInspectionImage(file: File): Promise<CompressedImage> {
  const image = await loadImage(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("This browser could not prepare the photograph.");
  }

  context.drawImage(image, 0, 0, width, height);
  let quality = START_QUALITY;
  let blob = await canvasToBlob(canvas, quality);

  for (let attempt = 0; attempt < 8 && blob && blob.size > TARGET_BYTES; attempt += 1) {
    quality = Math.max(0.4, quality - 0.07);
    blob = await canvasToBlob(canvas, quality);
  }

  if (!blob) {
    throw new Error("The photograph could not be compressed. Try a different image.");
  }

  if (blob.size > TARGET_BYTES) {
    throw new Error("That photograph is still too large after compression. Try a smaller image.");
  }

  return { blob, width, height };
}
