import * as cheerio from "cheerio";

export type ParsedStep = {
  description: string;
  durationMinutes: number;
  /** true when durationMinutes was guessed, not found in the recipe text */
  estimated: boolean;
  /** Optional longer notes extracted from HowToStep.description */
  notes?: string;
  /** Auto-detected step type */
  stepType: "active" | "passive";
};

export type ParsedRecipe = {
  name: string;
  steps: ParsedStep[];
};

// ---------------------------------------------------------------------------
// ISO 8601 duration parser  "PT1H20M" → 80,  "PT30M" → 30,  "PT2H" → 120
// ---------------------------------------------------------------------------
function parseIso8601Duration(duration: string): number {
  const match = duration.match(/PT?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/i);
  if (!match) return 0;
  const hours = parseInt(match[1] ?? "0", 10);
  const mins = parseInt(match[2] ?? "0", 10);
  return hours * 60 + mins;
}

// ---------------------------------------------------------------------------
// Attempt to guess duration from step text e.g. "cook for 10 minutes"
// ---------------------------------------------------------------------------
function guessMinutesFromText(text: string): number {
  const match = text.match(/(\d+)\s*(?:to\s*\d+\s*)?min(?:ute)?s?/i);
  if (match) return parseInt(match[1], 10);
  const hrMatch = text.match(/(\d+)\s*hour/i);
  if (hrMatch) return parseInt(hrMatch[1], 10) * 60;
  return 0;
}

// ---------------------------------------------------------------------------
// Passive step keyword detection
// ---------------------------------------------------------------------------
const PASSIVE_KEYWORDS =
  /\b(simmer|rest|marinate|cool|refrigerate|chill|set aside|stand|wait|soak|proof|rise|bake|roast|steam|slow.?cook|preheat|let .{0,20} sit)\b/i;

function detectStepType(text: string): "active" | "passive" {
  return PASSIVE_KEYWORDS.test(text) ? "passive" : "active";
}

// ---------------------------------------------------------------------------
// Normalise a single instruction element into { description, notes }
// ---------------------------------------------------------------------------
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractStepData(instruction: any): { description: string; notes?: string } {
  if (typeof instruction === "string") return { description: instruction.trim() };
  // HowToStep with both name and description: name → description, description → notes
  if (instruction?.name && instruction?.description) {
    const name = String(instruction.name).trim();
    const desc = String(instruction.description).trim();
    // Only use as notes if it adds meaningful content beyond the name
    const notes = desc !== name && desc.length > name.length ? desc : undefined;
    return { description: name, notes };
  }
  if (instruction?.text) return { description: String(instruction.text).trim() };
  if (instruction?.name) return { description: String(instruction.name).trim() };
  return { description: "" };
}

// ---------------------------------------------------------------------------
// Flatten HowToSection / HowToStep / string array into parsed step data
// ---------------------------------------------------------------------------
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function flattenInstructions(instructions: any[]): { description: string; notes?: string; original: any }[] {
  const result: { description: string; notes?: string; original: any }[] = [];
  for (const item of instructions) {
    if (typeof item === "string") {
      result.push({ description: item.trim(), original: item });
    } else if (item?.["@type"] === "HowToSection") {
      const sectionItems = item.itemListElement ?? [];
      for (const sub of sectionItems) {
        const data = extractStepData(sub);
        if (data.description) result.push({ ...data, original: sub });
      }
    } else {
      const data = extractStepData(item);
      if (data.description) result.push({ ...data, original: item });
    }
  }
  return result.filter((r) => r.description);
}

// ---------------------------------------------------------------------------
// Find the Recipe JSON-LD object inside parsed ld+json blobs
// ---------------------------------------------------------------------------
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function findRecipe(blob: any): any | null {
  if (!blob) return null;
  if (blob["@type"] === "Recipe") return blob;
  // Could be an array type e.g. ["Recipe", "Thing"]
  if (Array.isArray(blob["@type"]) && blob["@type"].includes("Recipe")) return blob;
  // Nested inside @graph
  if (Array.isArray(blob["@graph"])) {
    for (const node of blob["@graph"]) {
      const found = findRecipe(node);
      if (found) return found;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Main export: parse HTML and extract a recipe
// ---------------------------------------------------------------------------
export function parseRecipeFromHtml(html: string): ParsedRecipe | null {
  const $ = cheerio.load(html);

  const scripts = $('script[type="application/ld+json"]');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let recipe: any = null;

  scripts.each((_, el) => {
    if (recipe) return; // already found
    try {
      const text = $(el).html() ?? "";
      const blob = JSON.parse(text);
      // blob can be an object or an array
      const candidates = Array.isArray(blob) ? blob : [blob];
      for (const candidate of candidates) {
        const found = findRecipe(candidate);
        if (found) {
          recipe = found;
          break;
        }
      }
    } catch {
      // malformed JSON — skip
    }
  });

  if (!recipe) return null;

  const name: string = recipe.name ?? "Untitled Recipe";
  const instructions = recipe.recipeInstructions ?? [];
  const rawSteps = flattenInstructions(
    Array.isArray(instructions) ? instructions : [instructions]
  );

  if (rawSteps.length === 0) return null;

  // Attempt per-step duration, falling back to totalTime / stepCount
  const totalTimeMinutes = parseIso8601Duration(recipe.totalTime ?? "");
  const fallbackPerStep =
    totalTimeMinutes > 0 ? Math.round(totalTimeMinutes / rawSteps.length) : 5;

  const steps: ParsedStep[] = rawSteps.map(({ description, notes, original }) => {
    let duration = 0;
    let estimated = false;
    if (original?.timeRequired) {
      duration = parseIso8601Duration(String(original.timeRequired));
    }
    if (!duration) duration = guessMinutesFromText(description);
    if (!duration) {
      duration = fallbackPerStep;
      estimated = true;
    }
    return {
      description,
      durationMinutes: duration,
      estimated,
      notes: notes || undefined,
      stepType: detectStepType(description),
    };
  });

  return { name, steps };
}
