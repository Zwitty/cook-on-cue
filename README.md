# Cook On Cue

A browser app that helps you coordinate dinner timing across multiple recipes. Set a target dinner time, add your dishes (by pasting a recipe URL or entering steps manually), and the app works backwards to produce a single merged timeline telling you exactly when to start every step. No backend, no account — state persists entirely in `localStorage`.

---

## How It Works

1. **Pick a dinner time** — enter when you want to eat.
2. **Add dishes** — paste a recipe URL (steps are extracted automatically via schema.org JSON-LD) or enter steps manually.
3. **View the timeline** — all steps across all dishes are merged into one chronological list, scheduled backwards from dinner time.
4. **Cook** — follow the timeline; a live "NOW" indicator tracks your position.

---

## Tech Stack

- **Framework**: Next.js (App Router, TypeScript, Tailwind CSS, Turbopack)
- **HTML parsing**: `cheerio` (server-side Route Handler, avoids CORS)
- **Persistence**: `localStorage` via a custom hook
- **Styling**: Tailwind CSS — no external component library

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx              ← setup wizard (dinner time + dishes)
│   ├── timeline/page.tsx     ← timeline view
│   └── api/recipe/route.ts   ← server-side recipe URL fetcher
├── components/
│   ├── setup/                ← DinnerTimePicker, DishList, AddDishPanel, StepEditor
│   └── timeline/             ← Timeline, TimelineItem, NowIndicator
├── lib/
│   ├── types.ts              ← shared TypeScript types
│   ├── recipeParser.ts       ← schema.org extraction (cheerio)
│   ├── timelineCalculator.ts ← backwards scheduling algorithm
│   └── storage.ts            ← localStorage helpers
└── hooks/
    └── useDinnerPlan.ts      ← central state + auto-persistence
```

---

## Scheduling Algorithm

Steps are scheduled by working **backwards** from dinner time — the last step of each dish ends at dinner, and each preceding step ends where the next begins. Steps from all dishes are then merged and sorted by start time into a single timeline.

**Example** — Dinner at 7:00 PM:

| Step | Duration | Start | End |
|------|----------|-------|-----|
| Boil water | 10 min | 5:25 PM | 5:35 PM |
| Cook pasta | 20 min | 5:35 PM | 5:55 PM |
| Drain & plate | 5 min | 5:55 PM | 6:00 PM |

---

## Future Ideas

- LLM fallback for recipe sites without schema.org JSON-LD
- Parallel lanes view showing dishes side-by-side
- Active cooking mode — full-screen countdown to the next step
- Share a plan via URL (base64-encoded state in the hash)
- Drag-to-reorder steps within a dish

