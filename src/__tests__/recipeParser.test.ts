import { describe, it, expect } from "vitest";
import { parseRecipeFromHtml } from "@/lib/recipeParser";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeHtml(ldJson: object | object[]): string {
  return `<html><head><script type="application/ld+json">${JSON.stringify(ldJson)}</script></head></html>`;
}

function makeRecipe(overrides: object = {}) {
  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: "Test Recipe",
    recipeInstructions: [
      { "@type": "HowToStep", text: "Chop the onions" },
      { "@type": "HowToStep", text: "Fry in a pan for 5 minutes" },
    ],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Null / no-recipe cases
// ---------------------------------------------------------------------------

describe("parseRecipeFromHtml — no recipe", () => {
  it("returns null when there is no ld+json script", () => {
    expect(parseRecipeFromHtml("<html><body>hello</body></html>")).toBeNull();
  });

  it("returns null when ld+json is not a Recipe type", () => {
    const html = makeHtml({ "@type": "Person", name: "Alice" });
    expect(parseRecipeFromHtml(html)).toBeNull();
  });

  it("returns null when ld+json JSON is malformed", () => {
    const html = `<html><head><script type="application/ld+json">{broken json</script></head></html>`;
    expect(parseRecipeFromHtml(html)).toBeNull();
  });

  it("returns null when Recipe has no recipeInstructions", () => {
    const html = makeHtml({ "@type": "Recipe", name: "Bare Recipe" });
    expect(parseRecipeFromHtml(html)).toBeNull();
  });

  it("returns null when recipeInstructions is an empty array", () => {
    const html = makeHtml(makeRecipe({ recipeInstructions: [] }));
    expect(parseRecipeFromHtml(html)).toBeNull();
  });

  it("returns null when all instruction text is empty", () => {
    const html = makeHtml(makeRecipe({ recipeInstructions: [{ "@type": "HowToStep", text: "   " }] }));
    // trimmed text is empty — filtered out
    expect(parseRecipeFromHtml(html)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Recipe name extraction
// ---------------------------------------------------------------------------

describe("parseRecipeFromHtml — name", () => {
  it("extracts the recipe name", () => {
    const html = makeHtml(makeRecipe({ name: "Spaghetti Bolognese" }));
    expect(parseRecipeFromHtml(html)?.name).toBe("Spaghetti Bolognese");
  });

  it("falls back to 'Untitled Recipe' when name is missing", () => {
    const recipe = makeRecipe();
    // @ts-expect-error intentional
    delete recipe.name;
    const html = makeHtml(recipe);
    expect(parseRecipeFromHtml(html)?.name).toBe("Untitled Recipe");
  });
});

// ---------------------------------------------------------------------------
// String instructions
// ---------------------------------------------------------------------------

describe("parseRecipeFromHtml — string instructions", () => {
  it("parses plain string instructions", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: ["Boil water", "Add pasta"],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps).toHaveLength(2);
    expect(result?.steps[0].description).toBe("Boil water");
    expect(result?.steps[1].description).toBe("Add pasta");
  });
});

// ---------------------------------------------------------------------------
// HowToStep objects
// ---------------------------------------------------------------------------

describe("parseRecipeFromHtml — HowToStep objects", () => {
  it("extracts description from HowToStep.text", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [{ "@type": "HowToStep", text: "Preheat oven to 200°C" }],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps[0].description).toBe("Preheat oven to 200°C");
  });

  it("uses name as description and description as notes when both present", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [
        {
          "@type": "HowToStep",
          name: "Brown the butter",
          description: "Brown the butter in a heavy-bottomed pan until it smells nutty.",
        },
      ],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps[0].description).toBe("Brown the butter");
    expect(result?.steps[0].notes).toBe("Brown the butter in a heavy-bottomed pan until it smells nutty.");
  });

  it("does not set notes when name and description are identical", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [
        { "@type": "HowToStep", name: "Chop onions", description: "Chop onions" },
      ],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps[0].notes).toBeUndefined();
  });

  it("falls back to HowToStep.name when text is absent", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [{ "@type": "HowToStep", name: "Season the meat" }],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps[0].description).toBe("Season the meat");
  });
});

// ---------------------------------------------------------------------------
// HowToSection support
// ---------------------------------------------------------------------------

describe("parseRecipeFromHtml — HowToSection", () => {
  it("flattens HowToSection sub-steps", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [
        {
          "@type": "HowToSection",
          name: "Make the sauce",
          itemListElement: [
            { "@type": "HowToStep", text: "Sauté garlic" },
            { "@type": "HowToStep", text: "Add tomatoes" },
          ],
        },
      ],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps).toHaveLength(2);
    expect(result?.steps[0].description).toBe("Sauté garlic");
    expect(result?.steps[1].description).toBe("Add tomatoes");
  });
});

// ---------------------------------------------------------------------------
// @graph support
// ---------------------------------------------------------------------------

describe("parseRecipeFromHtml — @graph", () => {
  it("finds a Recipe nested inside @graph", () => {
    const html = makeHtml({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebPage", name: "Food site" },
        makeRecipe({ name: "Graph Recipe" }),
      ],
    });
    expect(parseRecipeFromHtml(html)?.name).toBe("Graph Recipe");
  });

  it("handles ld+json array at top level", () => {
    const html = makeHtml([
      { "@type": "Organization", name: "publisher" },
      makeRecipe({ name: "Array Recipe" }),
    ]);
    expect(parseRecipeFromHtml(html)?.name).toBe("Array Recipe");
  });

  it("handles array @type on the recipe node", () => {
    const html = makeHtml({
      "@type": ["Recipe", "Thing"],
      name: "Multi-type Recipe",
      recipeInstructions: [{ "@type": "HowToStep", text: "Mix well" }],
    });
    expect(parseRecipeFromHtml(html)?.name).toBe("Multi-type Recipe");
  });
});

// ---------------------------------------------------------------------------
// Duration parsing
// ---------------------------------------------------------------------------

describe("parseRecipeFromHtml — duration", () => {
  it("reads ISO 8601 duration from timeRequired on a step", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [
        { "@type": "HowToStep", text: "Simmer", timeRequired: "PT30M" },
      ],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps[0].durationMinutes).toBe(30);
    expect(result?.steps[0].estimated).toBe(false);
  });

  it("parses hours in ISO 8601 duration (PT1H20M)", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [
        { "@type": "HowToStep", text: "Roast", timeRequired: "PT1H20M" },
      ],
    }));
    expect(parseRecipeFromHtml(html)?.steps[0].durationMinutes).toBe(80);
  });

  it("guesses duration from step text when no timeRequired", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [
        { "@type": "HowToStep", text: "Cook for 20 minutes over medium heat" },
      ],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps[0].durationMinutes).toBe(20);
    expect(result?.steps[0].estimated).toBe(false);
  });

  it("guesses hours from step text (e.g. '2 hours')", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [
        { "@type": "HowToStep", text: "Marinate for 2 hours" },
      ],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps[0].durationMinutes).toBe(120);
  });

  it("falls back to totalTime / stepCount as estimated when no timing found", () => {
    const html = makeHtml(makeRecipe({
      totalTime: "PT30M",
      recipeInstructions: [
        { "@type": "HowToStep", text: "Combine ingredients" },
        { "@type": "HowToStep", text: "Serve immediately" },
      ],
    }));
    const result = parseRecipeFromHtml(html);
    // 30 min / 2 steps = 15 each
    expect(result?.steps[0].durationMinutes).toBe(15);
    expect(result?.steps[0].estimated).toBe(true);
  });

  it("uses 5 minutes as fallback when no timing info at all", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [
        { "@type": "HowToStep", text: "Season to taste" },
      ],
    }));
    const result = parseRecipeFromHtml(html);
    expect(result?.steps[0].durationMinutes).toBe(5);
    expect(result?.steps[0].estimated).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Passive step detection
// ---------------------------------------------------------------------------

describe("parseRecipeFromHtml — stepType detection", () => {
  it("marks a step with 'simmer' as passive", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [{ "@type": "HowToStep", text: "Simmer for 20 minutes" }],
    }));
    expect(parseRecipeFromHtml(html)?.steps[0].stepType).toBe("passive");
  });

  it("marks a step with 'bake' as passive", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [{ "@type": "HowToStep", text: "Bake at 180°C for 40 minutes" }],
    }));
    expect(parseRecipeFromHtml(html)?.steps[0].stepType).toBe("passive");
  });

  it("marks a step with 'rest' as passive", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [{ "@type": "HowToStep", text: "Let the meat rest for 10 minutes" }],
    }));
    expect(parseRecipeFromHtml(html)?.steps[0].stepType).toBe("passive");
  });

  it("marks a chopping step as active", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [{ "@type": "HowToStep", text: "Chop the onions finely" }],
    }));
    expect(parseRecipeFromHtml(html)?.steps[0].stepType).toBe("active");
  });

  it("marks a mixing step as active", () => {
    const html = makeHtml(makeRecipe({
      recipeInstructions: [{ "@type": "HowToStep", text: "Mix all dry ingredients together" }],
    }));
    expect(parseRecipeFromHtml(html)?.steps[0].stepType).toBe("active");
  });
});
