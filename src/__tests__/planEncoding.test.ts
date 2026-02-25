import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { encodePlan, decodePlan, readPlanHash, writePlanHash, clearPlanHash } from "@/lib/planEncoding";
import type { DinnerPlan } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SAMPLE_PLAN: DinnerPlan = {
  dinnerTime: "18:00",
  dishes: [
    {
      id: "dish-1",
      name: "Pasta",
      color: "orange",
      steps: [
        {
          id: "step-1",
          dishId: "dish-1",
          dishName: "Pasta",
          description: "Boil water",
          durationMinutes: 10,
          estimated: false,
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// happy-dom doesn't support CompressionStream — the uncompressed fallback
// path (byte[0] === 0) is exercised automatically.
// We also stub out CompressionStream to be undefined to force the fallback
// when it might exist in the env.
// ---------------------------------------------------------------------------

beforeEach(() => {
  // Ensure the fallback code-path is used
  vi.stubGlobal("CompressionStream", undefined);
  vi.stubGlobal("DecompressionStream", undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// ---------------------------------------------------------------------------
// encodePlan / decodePlan round-trip
// ---------------------------------------------------------------------------

describe("encodePlan + decodePlan", () => {
  it("returns a non-empty string", async () => {
    const encoded = await encodePlan(SAMPLE_PLAN);
    expect(typeof encoded).toBe("string");
    expect(encoded.length).toBeGreaterThan(0);
  });

  it("produces URL-safe characters (no +, /, or =)", async () => {
    const encoded = await encodePlan(SAMPLE_PLAN);
    expect(encoded).not.toContain("+");
    expect(encoded).not.toContain("/");
    expect(encoded).not.toContain("=");
  });

  it("round-trips a plan back to its original value", async () => {
    const encoded = await encodePlan(SAMPLE_PLAN);
    const decoded = await decodePlan(encoded);
    expect(decoded).toEqual(SAMPLE_PLAN);
  });

  it("round-trips an empty plan", async () => {
    const empty: DinnerPlan = { dinnerTime: "", dishes: [] };
    const encoded = await encodePlan(empty);
    const decoded = await decodePlan(encoded);
    expect(decoded).toEqual(empty);
  });

  it("round-trips a plan with buffer minutes and step metadata", async () => {
    const plan: DinnerPlan = {
      dinnerTime: "20:00",
      dishes: [
        {
          id: "d1",
          name: "Roast",
          color: "red",
          bufferMinutes: 15,
          steps: [
            {
              id: "s1",
              dishId: "d1",
              dishName: "Roast",
              description: "Roast chicken",
              durationMinutes: 60,
              estimated: false,
              notes: "Check internal temp",
              stepType: "passive",
            },
          ],
        },
      ],
    };
    const decoded = await decodePlan(await encodePlan(plan));
    expect(decoded).toEqual(plan);
  });
});

describe("decodePlan", () => {
  it("returns null for a completely invalid string", async () => {
    expect(await decodePlan("!!!invalid!!!")).toBeNull();
  });

  it("decodes any valid JSON from base64 (no structure validation)", async () => {
    // decodePlan does not validate the DinnerPlan shape — it just parses JSON.
    // Encode a raw JSON object (no compression prefix) via plain btoa.
    // Without a \x00 prefix byte, decompress falls through to TextDecoder on
    // the raw bytes since DecompressionStream is also stubbed to undefined.
    const raw = JSON.stringify({ foo: "bar" });
    const encoded = btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const result = await decodePlan(encoded);
    // decodePlan returns the parsed object (cast as DinnerPlan) — not null
    expect(result).not.toBeNull();
    // @ts-expect-error intentional — result is not a real DinnerPlan
    expect(result?.foo).toBe("bar");
  });
});

// ---------------------------------------------------------------------------
// readPlanHash / writePlanHash / clearPlanHash
// ---------------------------------------------------------------------------

describe("readPlanHash", () => {
  afterEach(() => {
    // Reset the hash after each test
    window.history.replaceState(null, "", window.location.pathname);
  });

  it("returns null when there is no hash", () => {
    expect(readPlanHash()).toBeNull();
  });

  it("returns null when hash has no 'plan' key", () => {
    window.history.replaceState(null, "", "#other=foo");
    expect(readPlanHash()).toBeNull();
  });

  it("returns the encoded value after writePlanHash", () => {
    writePlanHash("myencodedvalue");
    expect(readPlanHash()).toBe("myencodedvalue");
  });
});

describe("writePlanHash", () => {
  afterEach(() => {
    window.history.replaceState(null, "", window.location.pathname);
  });

  it("sets the URL hash with the plan key", () => {
    writePlanHash("abc123");
    expect(window.location.hash).toContain("plan=abc123");
  });

  it("overwrites an existing hash", () => {
    writePlanHash("first");
    writePlanHash("second");
    expect(readPlanHash()).toBe("second");
  });
});

describe("clearPlanHash", () => {
  it("removes the hash from the URL", () => {
    writePlanHash("something");
    clearPlanHash();
    expect(readPlanHash()).toBeNull();
    expect(window.location.hash).toBe("");
  });

  it("is a no-op when there is no hash", () => {
    expect(() => clearPlanHash()).not.toThrow();
  });
});
