/** Small, dependency-free helpers for ids and hashing (demo-grade, not cryptographic). */

export function uid(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${rand}`;
}

/** FNV-1a 32-bit, returned as base36. Deterministic across runs. */
export function hashString(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Two independent hashes joined: enough to avoid accidental collisions in a demo. */
export function longHash(input: string): string {
  return `${hashString(input)}${hashString(`neufin:${input}:salt`)}`;
}
