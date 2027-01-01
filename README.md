# Pizza Dough Generator

Pick a pizza style, how many, your oven and when you want to eat, and get the dough recipe: quantities, baker's percentages and a timed step-by-step method, with a cook mode, a dough timer and saved recipes. It covers Neapolitan, New York, Detroit and Roman al taglio (Bonci style) pizza.

It is plain HTML, CSS and JavaScript with no build step and no dependencies, so GitHub Pages serves the files as they are, and everything you save stays in your browser.

**Live:** [jfor12.github.io/pizza-dough-generator](https://jfor12.github.io/pizza-dough-generator/)

## What it does

It works as a short journey rather than one long page: pick a pizza (each style has its own
drawing), how many, your oven and when you want to eat, then see the recipe and cook.

- A progress bar across the top shows where you are, and an "order ticket" with the pizza you chose stays at the top.
- Hydration, room temperature and the poolish are under "Fine-tune the dough" on the recipe, so beginners never need them.
- Cook mode shows one step at a time in large text, with that step's timer as its main button (swipe or use Next and Back), and keeps the screen awake where the browser can.
- Every step has its own address (`#/pizza` … `#/cook/3`), so the back button works, and a shared recipe link opens straight on the recipe.
- Saved recipes, each with an optional note, and a dough timer that survives closing the tab; both open as sheets from the header.
- Opening the plain address again starts from the last recipe's choices (a shared link always wins).
- The plain address stays plain while you answer the questions. The settings go into the address on the recipe and in cook mode, where the link is shared.
- Printing gives the recipe and the whole method, whichever step is on screen.

Everything is stored in the browser only, under keys starting with `pizza:` (the other apps on jfor12.github.io share the same storage).

## How it works

```mermaid
flowchart LR
    A[Settings form] --> B[normaliseSettings]
    B --> C[computeRecipe]
    C --> D[Formula table<br>grams or cups, baker's %]
    C --> E[method<br>steps for style, oven, schedule]
    B <--> F[URL query<br>shareable recipe links]
    B <--> G[localStorage<br>saved recipes with notes, timer]
```

- **Baker's maths.** Every ingredient is a percentage of the flour weight, so the
  recipe scales cleanly from one pizza to twelve.
- **Oil and sugar where the style uses them.** Neapolitan is flour, water, salt and yeast only. New York adds 2.5% olive oil and 1.5% sugar (tenderness, and browning in a home oven), Detroit 2% oil and Roman al taglio 3% oil, as Bonci's tray dough does.

  | Style | Flour per pizza | Hydration | Salt |
  |---|---|---|---|
  | Neapolitan | 155 g | 68% | 2.8% |
  | New York | 170 g | 62% | 2.5% |
  | Detroit | 180 g | 72% | 2.2% |
  | Roman al taglio, Bonci style (40×30 cm tray) | 360 g | 82% (78–85%) | 2.5% |

- **Schedules.** Instant yeast is 1% of the flour for a quick same-day rise, 0.4%
  overnight and 0.2% for a 2–3 day cold ferment.
- **How long it takes.** Each method step has a typical duration (`DURATIONS` in
  `method.js`). Their sum is the time from starting to the first pizza going in the
  oven, shown on the schedule buttons and above the method (quick: about 4 hours;
  overnight: about 20; long: about 2 days; a poolish adds 14). The oven preheat
  overlaps the proof, so it doesn't add to the total.
- **Ready by.** Pick when you want to bake and every step shows its clock time,
  counted back from that moment.
- **Room temperature.** Yeast goes down 5% per degree above 22°C and up 5% per
  degree below it, capped at ±50%. The rise step says whether to expect it to
  take longer or shorter.
- **Poolish.** 30% of the flour becomes a 100%-hydration pre-ferment with 0.1%
  yeast. The main dough gets the remainder, so the overall formula is unchanged.
- **Units.** Grams, or cups, ounces and teaspoons (flour at 125 g per cup, water
  at 237 g per cup), with grams always shown alongside.

## Files

| File | What it does |
|---|---|
| `index.html` | The page: one section per step, the pizza drawings (an SVG sprite), the tips and glossary text |
| `styles.css` | All styles: light and dark themes, print layout |
| `dough.js` | The recipe maths: pure functions, no DOM |
| `method.js` | The step-by-step method for a recipe, in either unit system |
| `app.js` | The journey (steps, progress, cook mode), reads the form, renders the recipe, saving and the planner |
| `timer.js` | The dough timer: presets from the recipe, a custom time, and an end time that survives reloads |
| `store.js` | Settings, saved recipes and the timer kept in the browser, under `pizza:` keys |
| `ui.js` | Shared page helpers: finding an element, the status line, the timer and saved-recipe sheets |
| `theme.js`, `wake.js` | Light and dark theme; keeping the screen awake in cook mode |
| `tests/` | Unit tests for the maths and method, and browser tests of the page |
| `fonts/` | Fredoka (headings and numbers) and Nunito (text), self-hosted (SIL Open Font License) |

## Running it locally

The page uses ES modules, so open it through a local server rather than straight from the file:

```bash
python3 -m http.server     # then open http://localhost:8000
```

## Tests

```bash
npm test                   # unit tests for the maths and method (Node 26)

npm install --no-save playwright@1.63.0 && npx playwright install chromium webkit   # once, for the next one
npm run test:browser       # the page as a visitor uses it, on a phone and a computer size
TEST_BROWSER=webkit npm run test:browser # the same in Safari's engine
```

The browser tests choose a pizza, follow the recipe, cook, plan, save, share and run the timer, and fail on any script error or sideways scrolling.

GitHub runs them all on every pull request and push to `main` (`.github/workflows/ci.yml`).

## Deployment

GitHub Pages serves the repository from `main` as it is; there is nothing to build.

## Notes

- Ideas not built yet: more styles (Sicilian, focaccia) and a sourdough starter calculator.
