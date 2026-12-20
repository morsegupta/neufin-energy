export const ACCEPTED_TYPES = [".pdf", ".png", ".jpg", ".jpeg", ".csv"];
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export type FileCheck = { ok: true; kind: "csv" | "document" } | { ok: false; error: string };

export function checkUploadFile(file: { name: string; size: number }): FileCheck {
  const lower = file.name.toLowerCase();
  const ext = lower.slice(lower.lastIndexOf("."));
  if (!ACCEPTED_TYPES.includes(ext)) return { ok: false, error: `“${file.name}” isn't a supported file. Use PDF, PNG, JPG or CSV.` };
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: `“${file.name}” is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 10 MB.` };
  if (file.size === 0) return { ok: false, error: `“${file.name}” is empty.` };
  return { ok: true, kind: ext === ".csv" ? "csv" : "document" };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
