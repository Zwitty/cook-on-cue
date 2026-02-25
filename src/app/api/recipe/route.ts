import { NextRequest, NextResponse } from "next/server";
import { parseRecipeFromHtml } from "@/lib/recipeParser";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  let decodedUrl: string;
  try {
    decodedUrl = decodeURIComponent(url);
    new URL(decodedUrl); // validate it's a real URL
  } catch {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  let html: string;
  try {
    const response = await fetch(decodedUrl, {
      headers: {
        // Mimic a real browser to avoid being blocked by recipe sites
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      // Prevent the server from waiting forever on slow sites
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch URL (HTTP ${response.status})` },
        { status: 502 }
      );
    }

    html = await response.text();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown fetch error";
    return NextResponse.json({ error: `Could not reach URL: ${message}` }, { status: 500 });
  }

  const recipe = parseRecipeFromHtml(html);

  if (!recipe) {
    return NextResponse.json(
      {
        error:
          "No schema.org Recipe data found on that page. Try adding the dish manually.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json(recipe);
}
