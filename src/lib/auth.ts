import type { PartnerId } from "../types";

const SESSION_KEY = "ai_sprint_hub_session_v1";
const SALT = "ai-sprint-hub-binit-arman-v1::";

// Default starter salted SHA-256 hashes:
// binit -> "binit2026"
// arman -> "arman2026"
// Users can change their own password anytime inside Sync & Settings.
// Note: Client-side auth separates workspaces & prevents accidental cross-edits.
// For server-enforced public security, enable Supabase Auth with RLS policies.
export const DEFAULT_PASSWORDS: Record<PartnerId, string> = {
  binit: "binit2026",
  arman: "arman2026"
};

export async function hashPassword(password: string): Promise<string> {
  const input = `${SALT}${password}`;
  if (window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Simple fallback hash for non-HTTPS contexts where subtle crypto is unavailable
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, "0")}${(h1 >>> 0).toString(16).padStart(8, "0")}`;
}

export async function verifyLogin(
  userIdInput: string,
  passwordInput: string,
  customHashes?: Partial<Record<PartnerId, string>>
): Promise<{ ok: boolean; user?: PartnerId; error?: string }> {
  const cleanId = userIdInput.trim().toLowerCase();
  if (cleanId !== "binit" && cleanId !== "arman") {
    return { ok: false, error: "Invalid ID. Use 'binit' or 'arman'." };
  }
  const user: PartnerId = cleanId;
  const enteredHash = await hashPassword(passwordInput);
  const expectedHash = customHashes?.[user] || (await hashPassword(DEFAULT_PASSWORDS[user]));
  if (enteredHash !== expectedHash) {
    return { ok: false, error: `Incorrect password for ${user === "binit" ? "Binit" : "Arman"}.` };
  }
  return { ok: true, user };
}

export function getSavedSession(): PartnerId | null {
  try {
    const v = localStorage.getItem(SESSION_KEY);
    return v === "binit" || v === "arman" ? v : null;
  } catch {
    return null;
  }
}

export function saveSession(user: PartnerId): void {
  try {
    localStorage.setItem(SESSION_KEY, user);
  } catch { /* noop */ }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch { /* noop */ }
}
