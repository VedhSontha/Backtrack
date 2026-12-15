const SUPPORTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 20 * 1024 * 1024;

export function isSupportedImage(type: string): boolean {
  return SUPPORTED.includes(type);
}

/** A friendly reason a photo can't be used, or null if it's fine. */
export function imageProblem(f: { type: string; size: number; name: string }): string | null {
  if (/heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name)) return "Please use a JPG or PNG photo.";
  if (!isSupportedImage(f.type)) return "Please use a JPG or PNG photo.";
  if (f.size > MAX_BYTES) return "That photo is too large. Try one under 20 MB.";
  return null;
}

/** Browser only: downscale so the long edge is at most `maxEdge` px and re-encode as JPEG. */
export async function prepareImage(file: File, maxEdge = 1600): Promise<{ base64: string; mediaType: "image/jpeg" }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  return { base64: dataUrl.slice(dataUrl.indexOf(",") + 1), mediaType: "image/jpeg" };
}
