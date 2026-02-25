/**
 * Encode/decode a DinnerPlan to/from a URL-safe base64 string.
 *
 * The plan is stored in the URL hash (#plan=<encoded>) so it is never sent
 * to the server.  We use the built-in Compression API (gzip) when available
 * for a smaller payload, with a plain-JSON-base64 fallback for older browsers.
 */

import type { DinnerPlan } from "./types";

const HASH_KEY = "plan";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toBase64Url(bytes: Uint8Array): string {
  let str = "";
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function compress(input: string): Promise<Uint8Array> {
  const enc = new TextEncoder().encode(input);
  if (typeof CompressionStream !== "undefined") {
    const cs = new CompressionStream("gzip");
    const writer = cs.writable.getWriter();
    writer.write(enc);
    writer.close();
    const chunks: Uint8Array[] = [];
    const reader = cs.readable.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value as Uint8Array);
    }
    const total = chunks.reduce((n, c) => n + c.length, 0);
    const result = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) { result.set(c, offset); offset += c.length; }
    return result;
  }
  // Fallback: prefix with "0" byte to mark uncompressed
  const fallback = new Uint8Array(1 + enc.length);
  fallback[0] = 0;
  fallback.set(enc, 1);
  return fallback;
}

async function decompress(bytes: Uint8Array): Promise<string> {
  // Uncompressed fallback marker
  if (bytes[0] === 0) return new TextDecoder().decode(bytes.slice(1));
  if (typeof DecompressionStream !== "undefined") {
    const ds = new DecompressionStream("gzip");
    const writer = ds.writable.getWriter();
    // Copy to a plain ArrayBuffer to satisfy strict BufferSource type
    const buf = new Uint8Array(bytes).buffer as ArrayBuffer;
    writer.write(buf);
    writer.close();
    const chunks: Uint8Array[] = [];
    const reader = ds.readable.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value as Uint8Array);
    }
    const total = chunks.reduce((n, c) => n + c.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) { out.set(c, offset); offset += c.length; }
    return new TextDecoder().decode(out);
  }
  // Should not reach here — treat as plain text
  return new TextDecoder().decode(bytes);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Encodes a DinnerPlan to a URL-safe base64 string (async, uses gzip). */
export async function encodePlan(plan: DinnerPlan): Promise<string> {
  const json = JSON.stringify(plan);
  const compressed = await compress(json);
  return toBase64Url(compressed);
}

/** Decodes a base64 string back to a DinnerPlan, or null on failure. */
export async function decodePlan(encoded: string): Promise<DinnerPlan | null> {
  try {
    const bytes = fromBase64Url(encoded);
    const json = await decompress(bytes);
    return JSON.parse(json) as DinnerPlan;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// URL hash helpers (synchronous read, async write)
// ---------------------------------------------------------------------------

/** Returns the encoded plan string from the URL hash, or null if absent. */
export function readPlanHash(): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash.slice(1); // strip leading #
  const params = new URLSearchParams(hash);
  return params.get(HASH_KEY);
}

/** Writes the encoded plan to the URL hash without triggering navigation. */
export function writePlanHash(encoded: string): void {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams();
  params.set(HASH_KEY, encoded);
  window.history.replaceState(null, "", `#${params.toString()}`);
}

/** Clears the plan hash from the URL. */
export function clearPlanHash(): void {
  if (typeof window === "undefined") return;
  window.history.replaceState(null, "", window.location.pathname);
}
