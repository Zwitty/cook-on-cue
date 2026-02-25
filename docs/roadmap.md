# Cook On Cue — Improvement Roadmap

All improvements are 100% browser and session-based. No backend, no accounts, no external services.
Items are ordered by priority. Tackle one at a time.

---

## Status Legend

- 🔲 Not started
- 🔄 In progress
- ✅ Done

---

## 1. ✅ Browser Notifications / Step Alarms

**Status:** Done
**Effort:** Low | **Impact:** High

### What
When the user enters the timeline view, the app arms a browser notification for each step's start time. At the right moment, a native OS notification fires: "Time to start: Boil water (Pasta) — 10 min".

### How
- On mount of the timeline page, call `Notification.requestPermission()`
- If granted, loop through `ScheduledStep[]` and schedule a `setTimeout` for each step whose `startTime` is in the future: `delay = startTime.getTime() - Date.now()`
- Inside each timeout callback, fire `new Notification(title, { body, icon })`
- Store all timeout IDs in a `useRef<number[]>` and clear them all on component unmount to avoid ghost notifications if the user navigates away
- Add a toggle in the timeline header: "🔔 Notify me" — only arm timers when enabled

### Files to touch
- `src/app/timeline/page.tsx` — permission request + timer arming/cleanup
- `src/hooks/useStepAlarms.ts` — new custom hook encapsulating all the above logic

### Edge cases
- User grants permission mid-session after first refusing — prompt again with a soft in-app button (browsers block re-requesting after denial)
- Steps already in the past at page-load time should be skipped silently
- If the user keeps the tab in the background (mobile), browsers may throttle or block `setTimeout` beyond ~1 min — add a note in the UI that the screen should stay active

---

## 2. ✅ Active Cooking Mode

**Status:** Done
**Effort:** Medium | **Impact:** High

### What
A full-screen `/cook` route optimised for hands-on use at the stove. Shows only the current step and a countdown to the next one. No distractions. Screen stays awake via the Wake Lock API.

### How
- New route `src/app/cook/page.tsx`
- Derives current/next step from `ScheduledStep[]` + `Date.now()` on a 1-second `setInterval`
- Three zones:
  - **Done** — greyed-out list of completed steps above
  - **Now** — large card with the active step, dish color background, countdown timer
  - **Up next** — smaller card showing the next step and how long until it starts
- "Skip" button advances the current step manually (bumps a `manualOffset` state)
- Wake Lock: `navigator.wakeLock.request("screen")` on mount, release on unmount
- Back button returns to `/timeline`

### Files to touch
- `src/app/cook/page.tsx` — new page
- `src/components/cook/CookStep.tsx` — large current-step card
- `src/components/cook/UpNextCard.tsx` — next-step preview
- `src/hooks/useCountdown.ts` — 1-second interval hook returning `{ minutes, seconds }`
- `src/app/timeline/page.tsx` — add "Start Cooking 🍳" CTA button linking to `/cook`

### Edge cases
- What if all steps are in the past? Show a "Dinner should be ready!" screen
- What if no steps are active yet? Show a countdown to the first step
- Wake Lock can be revoked by the OS (e.g. low battery) — re-request it on `visibilitychange`

---

## 3. ✅ Step Notes

**Status:** Done
**Effort:** Low | **Impact:** Medium

### What
Each step can have an optional freetext `notes` field for reminders like "make sure the pan is scorching hot" or "use salted water". Shown collapsed under the step description and expanded on tap.

### How
- Add `notes?: string` to the `Step` type in `src/lib/types.ts`
- In `StepEditor`, add a "Add note" toggle link below the description textarea. When toggled open, renders a second smaller textarea for notes. If notes already exist, show them immediately expanded.
- In `TimelineItem`, render notes as grey italic text below the description, behind a `▸ Note` expand toggle (local `useState` per item)
- In `AddDishPanel` URL flow, attempt to parse step `notes` from detailed `HowToStep.description` sub-fields if present (many recipes have both a `name` and a longer `description` on each step — `name` → description, `description` → notes)

### Files to touch
- `src/lib/types.ts`
- `src/lib/recipeParser.ts` — populate notes from `HowToStep.description`
- `src/components/setup/StepEditor.tsx`
- `src/components/timeline/TimelineItem.tsx`

---

## 4. ✅ Share via URL

**Status:** Done
**Effort:** Low | **Impact:** High

### What
A "Share Plan" button encodes the full `DinnerPlan` into the URL hash. Anyone opening the link gets the plan pre-loaded into their session. No server involved — the data lives entirely in the URL.

### How
- Encode: `JSON.stringify(plan)` → `TextEncoder` → `CompressionStream("gzip")` → `Uint8Array` → `btoa` → append to `window.location.hash`
- Decode on load: if `window.location.hash` starts with `#plan=`, reverse the process
- Do the decode check in `useDinnerPlan`'s hydration `useEffect`, *after* localStorage — URL hash takes priority (lets someone receive a shared link and override their existing plan)
- "Share Plan" button copies the full URL to clipboard via `navigator.clipboard.writeText(window.location.href)` and shows a brief "Copied!" toast
- After importing from a hash, offer "Save to this device" which writes it to localStorage

### Files to touch
- `src/lib/planEncoding.ts` — new file: `encodePlan(plan)` and `decodePlan(hash)` using CompressionStream
- `src/hooks/useDinnerPlan.ts` — check hash on hydration
- `src/app/page.tsx` — "Share Plan" button in the header

### Edge cases
- `CompressionStream` is available in all modern browsers but not Node.js — keep encode/decode client-only
- Very large plans (many dishes, many steps) may produce URLs too long for some share channels — warn if encoded length exceeds ~2000 chars

---

## 5. ✅ Print / Export

**Status:** Done
**Effort:** Low | **Impact:** Medium

### What
The timeline renders cleanly when printed or saved as a PDF. A "Print" button triggers `window.print()`. No extra pages or chrome ink wasted.

### How
- Add a `@media print` block to `globals.css` (or a dedicated `print.css` imported in `layout.tsx`):
  - Hide the sticky header, "Edit Plan" link, check-off buttons, and NowIndicator
  - Force `color: black`, `background: white` on all cards and the spine
  - Remove border-radius and shadows for crisp print output
  - Add `@page { margin: 1cm; }` and `page-break-inside: avoid` on each `TimelineItem`
- Add a print button to the timeline header: `<button onClick={() => window.print()}>🖨 Print</button>`
- The dinner time and dish color badges should render in greyscale gracefully via `print-color-adjust: exact` on the badges

### Files to touch
- `src/app/globals.css`
- `src/app/timeline/page.tsx` — print button in header

---

## 6. ✅ Multiple Saved Plans

**Status:** Done
**Effort:** Medium | **Impact:** Medium

### What
Save more than one plan to localStorage (e.g. "Sunday Roast", "Taco Night", "Christmas Dinner"). A plan picker appears before the setup wizard and lets the user create, load, duplicate, rename, or delete plans.

### How
- Change the localStorage schema from a single `dinner-plan` object to a collection:
  ```ts
  type SavedPlan = DinnerPlan & { id: string; name: string; savedAt: string };
  type PlanStore = { activePlanId: string | null; plans: Record<string, SavedPlan> };
  ```
- Store under key `"dinner-plans"` (different key from current `"dinner-plan"` to avoid conflicts)
- New route or modal screen: `PlanPicker` — shown if `plans` is non-empty before the setup wizard
  - List of saved plans with name, dish count, dinner time, saved date
  - "New Plan" button starts the wizard fresh
  - "Load" sets `activePlanId` and navigates into the wizard at the dishes step
  - "Duplicate" clones the plan with a new id and `name + " (copy)"`
  - "Delete" removes from the store (confirm dialog)
- `useDinnerPlan` is updated to operate on the active plan only

### Migration
- On first load with the new code, check if old `dinner-plan` key exists — if so, migrate it into the new `plans` store as "My Plan" and delete the old key

### Files to touch
- `src/lib/storage.ts` — new multi-plan storage helpers
- `src/lib/types.ts` — `SavedPlan`, `PlanStore`
- `src/hooks/useDinnerPlan.ts` — operate on active plan
- `src/app/page.tsx` — add plan picker step
- `src/components/setup/PlanPicker.tsx` — new component

---

## 7. ✅ Undo / Redo

**Status:** Done
**Effort:** Medium | **Impact:** Low

### What
`Ctrl+Z` / `Ctrl+Y` (or `Cmd+Z` / `Cmd+Shift+Z` on Mac) steps backwards and forwards through plan changes. Useful after accidentally deleting a dish or step.

### How
- In `useDinnerPlan`, maintain a `history: DinnerPlan[]` array and `historyIndex: number` alongside the current plan
- Every mutating action (`addDish`, `removeDish`, `updateDish`, `setDinnerTime`) pushes the *previous* plan onto the history stack before applying the change. Trim to 20 entries.
- `undo()` decrements `historyIndex` and sets plan; `redo()` increments it
- `useEffect` in `src/app/page.tsx` listens for `keydown` and calls `undo()`/`redo()` — remove listener on unmount
- Save to localStorage only on explicit changes, not on undo/redo steps (or save with a debounce)
- Show a subtle "Undid: removed Pasta" toast so the user knows something happened

### Files to touch
- `src/hooks/useDinnerPlan.ts`
- `src/app/page.tsx` — keyboard listener

---

## 8. ✅ Passive vs Active Step Distinction

**Status:** Done
**Effort:** Low | **Impact:** Medium

### What
Some steps need the cook's hands ("Chop the onions") while others are hands-off ("Simmer for 30 min", "Rest the meat"). Passive steps appear differently on the timeline — dashed border, 💤 badge — so the cook can see at a glance when they have free time.

### How
- Add `stepType: "active" | "passive"` to the `Step` type (default `"active"`)
- In `recipeParser.ts`, auto-detect passive steps after parsing with a keyword regex:
  ```ts
  const PASSIVE_KEYWORDS = /\b(simmer|rest|marinate|cool|refrigerate|chill|set aside|stand|wait|soak|proof|rise|bake|roast|steam|slow.?cook)\b/i;
  ```
  If the step text matches, set `stepType: "passive"`
- In `StepEditor`, show a small toggle button "Active / Passive" so the user can override
- In `TimelineItem`:
  - Passive steps: dashed card border, muted opacity by default (not the same as checked — just quieter), 💤 icon next to the duration chip
  - Active steps: no change from current

### Files to touch
- `src/lib/types.ts`
- `src/lib/recipeParser.ts`
- `src/components/setup/StepEditor.tsx`
- `src/components/timeline/TimelineItem.tsx`

---

## 9. ✅ Buffer Time Between Dishes

**Status:** Done
**Effort:** Low | **Impact:** Medium

### What
A per-dish optional buffer (in minutes) applied *after* the dish's last step. Effectively shifts the whole dish earlier in the timeline. Useful for: "I want the roast done 15 min before dinner so it can rest."

### How
- Add `bufferMinutes?: number` to the `Dish` type (default `0`)
- In `timelineCalculator.ts`, after calculating the dish's last step, subtract `bufferMinutes` from the `cursor` before moving to the next dish. This shifts the dish's entire block earlier.
- In `DishList`, show a small "⏱ +N min buffer" badge on dishes that have it
- In `AddDishPanel`, add a "Buffer time" number input below the step list with helper text: "Add buffer time after this dish finishes (e.g. resting time)"

### Files to touch
- `src/lib/types.ts`
- `src/lib/timelineCalculator.ts`
- `src/components/setup/AddDishPanel.tsx`
- `src/components/setup/DishList.tsx`

---

## 10. ✅ Drag to Reorder Steps

**Status:** Done
**Effort:** Medium | **Impact:** Medium

### What
Steps within a dish can be reordered by drag-and-drop directly in `StepEditor`. The timeline recalculates immediately on drop.

### How
- Use the native [HTML Drag and Drop API](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API) — no library needed
- Each `StepEditor` row gets `draggable={true}` and a drag handle icon (`⠿`) on the left
- `onDragStart` stores the dragged index in a `useRef`
- `onDragOver` on each row calls `e.preventDefault()` (required to allow drop) and highlights the row as a drop target
- `onDrop` computes the new order and updates the steps array in parent state via a new `reorderSteps(dishId, fromIndex, toIndex)` action in `useDinnerPlan`
- Touch drag is not supported by the native API — add a short "hold to drag" note under the step list on mobile

### Files to touch
- `src/hooks/useDinnerPlan.ts` — add `reorderSteps`
- `src/components/setup/StepEditor.tsx` — drag events + handle icon
- `src/components/setup/AddDishPanel.tsx` — wire up `reorderSteps` callback

---

## 11. ✅ PWA / Installable

**Status:** Done
**Effort:** Low | **Impact:** High

### What
The app can be installed to a phone or desktop home screen and works fully offline. Especially useful in the kitchen where you might not want to keep a browser tab open.

### How
- Add `public/manifest.json`:
  ```json
  {
    "name": "Cook On Cue",
    "short_name": "Cook On Cue",
    "start_url": "/",
    "display": "standalone",
    "background_color": "#030712",
    "theme_color": "#f97316",
    "icons": [{ "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" }]
  }
  ```
- Add a simple `<link rel="manifest">` in `layout.tsx`
- Add a minimal service worker at `public/sw.js` that caches the app shell on install and serves from cache on fetch (network-first for API routes, cache-first for static assets)
- Register the SW in a `useEffect` in `layout.tsx`: `navigator.serviceWorker.register("/sw.js")`
- Create the icon assets (192×192 and 512×512 PNG) — can use an emoji-to-PNG approach or a simple canvas-drawn icon

### Files to touch
- `public/manifest.json` — new
- `public/sw.js` — new
- `public/icon-192.png`, `public/icon-512.png` — new assets
- `src/app/layout.tsx` — manifest link + SW registration

---

## 12. ✅ Haptic Feedback on Check-off

**Status:** Done
**Effort:** Trivial | **Impact:** Medium (mobile)

### What
A short vibration pulse when the user checks off a step. Satisfying tactile confirmation that a step is done — especially useful with greasy hands when you can't look carefully at the screen.

### How
- One line in `TimelineItem.tsx`'s `onToggle` handler:
  ```ts
  if (!checked) navigator.vibrate?.(50); // 50ms pulse on check
  ```
- Use optional chaining (`?.`) so it silently no-ops on desktop where `vibrate` is undefined
- On uncheck, no vibration (or a double-pulse `[20, 30, 20]` to distinguish)

### Files to touch
- `src/components/timeline/TimelineItem.tsx`

---

## Priority Summary

| # | Feature | Effort | Impact | Status |
|---|---------|--------|--------|--------|
| 1 | Browser notifications / step alarms | Low | High | ✅ |
| 2 | Active cooking mode | Medium | High | ✅ |
| 3 | Step notes | Low | Medium | ✅ |
| 4 | Share via URL | Low | High | ✅ |
| 5 | Print / export | Low | Medium | ✅ |
| 6 | Multiple saved plans | Medium | Medium | ✅ |
| 7 | Undo / redo | Medium | Low | ✅ |
| 8 | Passive vs active steps | Low | Medium | ✅ |
| 9 | Buffer time between dishes | Low | Medium | ✅ |
| 10 | Drag to reorder steps | Medium | Medium | ✅ |
| 11 | PWA / installable | Low | High | ✅ |
| 12 | Haptic feedback on check-off | Trivial | Medium | ✅ |
