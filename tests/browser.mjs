// The page as a visitor uses it, on a phone and on a computer: choosing a pizza, the recipe, cook mode, the planner,
// saving, the timer, sharing and the theme. The maths has its own tests (dough.test.mjs).
// Run: npm run test:browser (needs Playwright, see the README).
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { serve, journeys, noSidewaysScroll } from './browser-helpers.mjs';

const { browser, origin } = await serve(fileURLToPath(new URL('..', import.meta.url)));
const NOW = new Date('2027-01-15T10:00:00Z');
const journey = journeys({ browser, origin, prepare: page => page.clock.install({ time: NOW }) });

const text = (page, selector) => page.locator(selector).innerText();
const waitText = (page, selector, pattern) => page.locator(selector).filter({ hasText: pattern }).waitFor();
const onScreen = (page, name) => page.locator(`#screen-${name}`).waitFor();
const recipe = '?style=neapolitan&count=2&hydration=68&oven=home&time=quick';
const openRecipe = async (page, query = recipe) => { await page.goto(`${origin}/${query}`); await onScreen(page, 'recipe'); };
const amounts = page => page.locator('#formula td').allInnerTexts();

journey('choosing a pizza leads to its recipe, and cooking goes through every step', async ({ page }) => {
  await page.goto(origin);
  await page.getByText('New York', { exact: true }).click();
  await page.clock.runFor(300); // the card moves on by itself after a moment
  await onScreen(page, 'count');
  await noSidewaysScroll(page);
  await page.getByRole('button', { name: 'One more' }).click();
  await page.getByRole('button', { name: 'One more' }).click();
  await page.getByRole('button', { name: 'One fewer' }).click();
  assert.equal(await page.locator('#count-row svg').count(), 3);
  await page.getByRole('button', { name: 'Next: your oven' }).click();
  await page.getByText('Home oven', { exact: true }).click();
  await page.clock.runFor(300);
  await onScreen(page, 'when');
  await noSidewaysScroll(page);
  await page.getByText('Tomorrow', { exact: true }).click();
  await page.getByRole('button', { name: 'See my recipe' }).click();
  await onScreen(page, 'recipe');
  assert.equal(await text(page, '#recipe-title'), '3 New York pizzas');
  assert.match(await text(page, '#recipe-meta'), /overnight schedule · home oven/);
  assert.match(await text(page, '#formula'), /Flour\s+\d+ ?g/);
  await noSidewaysScroll(page);

  await page.getByRole('button', { name: 'Start cooking' }).click();
  await onScreen(page, 'cook');
  const total = await page.locator('#steps > li').count();
  assert.ok(total > 4);
  for (let n = 1; n < total; n++) {
    await waitText(page, '#cook-count', `Step ${n} of ${total}`);
    assert.equal(await page.locator('#steps > li:visible').count(), 1);
    await page.getByRole('button', { name: 'Next step' }).click();
  }
  await page.getByRole('button', { name: 'Done' }).click();
  await onScreen(page, 'recipe');
  await waitText(page, '#status', 'Buon appetito!');
});

journey('going back, the progress bar and the order ticket keep the choices', async ({ page }) => {
  await page.goto(`${origin}/#/count`);
  await page.locator('#count').fill('40');
  await page.locator('#count').blur();
  assert.equal(await page.locator('#count').inputValue(), '12'); // no more than twelve
  assert.ok(await page.getByRole('button', { name: 'One more' }).isDisabled());
  await page.getByRole('button', { name: 'Next: your oven' }).click();
  await onScreen(page, 'oven');
  await page.goBack();
  await onScreen(page, 'count');
  await page.locator('.progress a[data-go="when"]').click();
  await onScreen(page, 'when');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await onScreen(page, 'oven');
  assert.match(await text(page, '#ticket-title'), /12 Neapolitan pizzas/);
  await page.locator('#ticket').click();
  await onScreen(page, 'pizza');
  // Opening the plain address again starts from the first question, with the last choices.
  await page.goto('about:blank');
  await page.goto(origin);
  await onScreen(page, 'pizza');
  assert.equal(await page.locator('#count').inputValue(), '12');
});

journey('a shared link opens the same recipe for someone else', async ({ page, context }) => {
  await openRecipe(page, '?style=roman&count=3&hydration=78&oven=home&time=long&temp=25&poolish=1');
  assert.equal(await text(page, '#recipe-title'), '3 Roman trays');
  assert.match(await text(page, '#recipe-meta'), /78% hydration.*with poolish · 25°C room/);
  const other = await (await context.browser().newContext()).newPage();
  await other.goto(page.url());
  assert.deepEqual(await amounts(other), await amounts(page));
  await other.context().close();
  // Nonsense in a link never reaches the page.
  await openRecipe(page, '?style=%3Cimg%20src=x%3E&count=-5&hydration=abc&oven=moon&time=never');
  assert.equal(await text(page, '#recipe-title'), '1 Neapolitan pizza');
  assert.equal(await page.locator('#recipe img').count(), 0);
});

journey('fine-tuning changes the amounts, and units are remembered', async ({ page }) => {
  await openRecipe(page);
  const before = await amounts(page);
  await page.locator('#tune summary').click();
  for (const [value, hint] of [['57', /denser dough/], ['64', /good for beginners/], ['72', /wet hands/], ['80', /Very sticky/]]) {
    await page.locator('#hydration').fill(value);
    assert.match(await text(page, '#hydration-hint'), hint);
  }
  assert.equal(await text(page, '#hydration-out'), '80%');
  assert.notDeepEqual(await amounts(page), before);
  const yeast = () => page.locator('#formula tr[data-kind="yeast"] td').first().innerText();
  const normal = await yeast();
  await page.locator('#room-temp').fill('29');
  assert.notEqual(await yeast(), normal);
  await page.getByText('Use a poolish').click();
  assert.match(await text(page, '#formula'), /Poolish, the day before[\s\S]*Main dough, plus the poolish/i);
  await page.getByRole('button', { name: 'Cups & oz' }).click();
  assert.match(await text(page, '#formula'), /cup/);
  await noSidewaysScroll(page);
  await page.reload();
  await onScreen(page, 'recipe');
  assert.equal(await page.getByRole('button', { name: 'Cups & oz' }).getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#hydration').inputValue(), '80');
});

journey('a pan pizza in a pizza oven gets a warning', async ({ page }) => {
  await openRecipe(page, '?style=detroit&count=1&hydration=72&oven=pizza&time=quick');
  assert.match(await text(page, '#oven-warning'), /Detroit pizza needs a longer, gentler bake/);
  await page.locator('.progress a[data-go="oven"]').click();
  assert.match(await text(page, '#oven-hint'), /home oven is the better choice/);
  await page.locator('label.card', { hasText: 'Home oven' }).click(); // the radio itself is invisible: visitors tap its card
  assert.ok(await page.locator('#oven-hint').isHidden());
});

journey('the planner works out when to do each step', async ({ page }) => {
  await page.goto(`${origin}/#/when`);
  await page.locator('#ready-by').fill('2027-01-15T19:00');
  await waitText(page, '#ready-hint', /Mix \d\d:\d\d · .*Bake 1[89]:\d\d/);
  await page.locator('.progress a[data-go="cook"]').click();
  await page.getByRole('button', { name: 'Show all steps' }).click();
  assert.ok(await page.locator('.step__clock:visible').count() > 3);
  assert.equal(await page.locator('#steps > li:visible').count(), await page.locator('#steps > li').count());
  await page.getByRole('button', { name: 'One step at a time' }).click();
  await page.reload(); // the time is kept
  await page.locator('.progress a[data-go="when"]').click();
  assert.equal(await page.locator('#ready-by').inputValue(), '2027-01-15T19:00');
  await page.locator('#ready-by').fill('2027-01-15T10:30');
  await waitText(page, '#ready-hint', /too soon/);
  await page.getByRole('button', { name: 'Clear' }).click();
  await waitText(page, '#ready-hint', /Pick a time/);
});

journey('recipes are saved with a note, updated, opened again and deleted', async ({ page }) => {
  const name = 'Friday <img src=x onerror=alert(1)>';
  await openRecipe(page);
  await page.getByRole('button', { name: 'Save', exact: true }).first().click();
  await page.getByLabel('Save this recipe as').fill(name);
  await page.locator('#save-note').fill('18 hours was <b>perfect</b>');
  await page.locator('#save-form button').click();
  await waitText(page, '#saved-empty', 'Saved “Friday');
  await page.getByLabel('Save this recipe as').fill(name.toUpperCase());
  await page.locator('#save-note').fill('Try 70% next time');
  await page.locator('#save-form button').click();
  await waitText(page, '#saved-empty', 'Updated “FRIDAY');
  assert.equal(await page.locator('#saved > li').count(), 1);
  assert.equal(await page.locator('#saved img, #saved b').count(), 0); // typed text stays text
  await page.locator('#saved-sheet [data-close]').click();
  assert.match(await text(page, '#recipe-note'), /Try 70% next time/);

  await page.goto('about:blank');
  await page.goto(origin);
  await page.locator('label.card', { has: page.locator('input[value="detroit"]') }).click();
  await page.getByRole('button', { name: 'Saved' }).click();
  await page.locator('.saved__load').click();
  await onScreen(page, 'recipe');
  assert.equal(await text(page, '#recipe-title'), '2 Neapolitan pizzas');
  await page.getByRole('button', { name: 'Saved' }).click();
  await page.locator('.saved__delete').click();
  await waitText(page, '#saved-empty', 'Deleted');
  await page.clock.runFor(4000);
  await waitText(page, '#saved-empty', 'Nothing saved yet');
  assert.ok(await page.locator('#recipe-note').isHidden());
});

journey('notes kept by the first version of the site are not lost', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('recipeNotes', JSON.stringify({ 'ny-4-62-home-overnight-direct': 'Best one so far' })));
  await page.goto(origin);
  await page.getByRole('button', { name: 'Saved' }).click();
  assert.match(await text(page, '#saved'), /4 New York pizzas \(notes\)[\s\S]*Best one so far/);
});

journey('the timer runs, survives closing the page and says when it is done', async ({ page }) => {
  await openRecipe(page);
  await page.locator('#open-timer').click();
  await page.locator('#timer-hours').fill('0');
  await page.locator('#timer-minutes').fill('0');
  await page.locator('#timer-form button').click();
  await waitText(page, '#timer-status', 'Choose between 1 minute and 72 hours');
  await page.locator('#timer-presets button').first().click();
  await waitText(page, '#timer-status', /running\. Ends at/);
  await page.getByRole('button', { name: 'Stop' }).click();
  await waitText(page, '#timer-status', 'Timer stopped');
  await page.locator('#timer-minutes').fill('10');
  await page.locator('#timer-form button').click();
  await page.clock.runFor(61_000);
  assert.match(await text(page, '#timer-display'), /^00:08:5\d$/);
  await page.reload();
  await page.locator('#timer-pill').click();
  await waitText(page, '#timer-status', 'kept going while the page was closed');
  await page.locator('#timer-sheet').click({ position: { x: 2, y: 2 } }); // a tap outside closes it
  assert.ok(await page.locator('#timer-sheet').isHidden());
  await page.clock.runFor(10 * 60_000);
  assert.match(await page.title(), /^Dough ready!/);
  assert.ok(await page.locator('#timer-pill').isHidden());
});

journey('a step in the method starts its own timer and explains itself', async ({ page, size }) => {
  await page.goto(`${origin}/${recipe}#/cook`);
  await page.getByRole('button', { name: 'Show all steps' }).click();
  const answer = page.locator('.step__why').first();
  if (size === 'phone') { // computers have room to show every explanation at once
    const why = page.locator('.why-toggle').first();
    assert.ok(await answer.isHidden());
    await why.click();
    assert.ok(await answer.isVisible());
    await why.click();
    assert.ok(await answer.isHidden());
  } else assert.ok(await answer.isVisible());
  await page.locator('#steps [data-timer]').first().click();
  await page.locator('#timer-pill').waitFor();
});

journey('copying, sharing and printing the recipe', async ({ page, context }) => {
  const webkit = context.browser().browserType().name() === 'webkit'; // no clipboard permission to grant: note what is copied
  if (!webkit) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(webkit => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    window.print = () => { window.printed = true; };
    if (webkit) Object.defineProperty(navigator, 'clipboard', { value: { writeText: async copied => { window.copied = copied; }, readText: async () => window.copied } });
  }, webkit);
  await openRecipe(page);
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await waitText(page, '#status', 'Recipe copied.');
  assert.match(await clipboard(), /^2 Neapolitan pizzas — [\s\S]*- Flour: \d+[\s\S]*Method\n1\. /);
  assert.doesNotMatch(await clipboard(), /<\w+/);
  await page.getByRole('button', { name: 'Share link' }).click();
  await waitText(page, '#status', 'Link copied');
  assert.equal(await clipboard(), page.url());
  await page.getByRole('button', { name: 'Print' }).click();
  assert.ok(await page.evaluate(() => window.printed));
});

journey('phones use their own share menu', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: async data => { window.shared = data; } }));
  await openRecipe(page);
  await page.getByRole('button', { name: 'Share link' }).click();
  const shared = await page.evaluate(() => window.shared);
  assert.equal(shared.text, '2 Neapolitan pizzas');
  assert.equal(shared.url, page.url());
}, { sizes: ['phone'] });

journey('swiping moves between steps, scrolling does not', async ({ page }) => {
  await page.goto(`${origin}/${recipe}#/cook`);
  await waitText(page, '#cook-count', /Step 1 of/);
  const swipe = (dx, dy = 0) => page.locator('#steps').evaluate((steps, [x, y]) => {
    // Plain events with the fingers attached: the test build of Safari's engine cannot construct Touch objects.
    const send = (type, touches, changedTouches) => steps.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches, changedTouches }));
    const from = { clientX: 200, clientY: 300 }, to = { clientX: 200 + x, clientY: 300 + y };
    send('touchstart', [from], [from]);
    send('touchend', [], [to]);
  }, [dx, dy]);
  await swipe(-120);
  await waitText(page, '#cook-count', /Step 2 of/);
  await swipe(-120, 200);
  await swipe(-30);
  assert.match(await text(page, '#cook-count'), /Step 2 of/);
  await swipe(120);
  await waitText(page, '#cook-count', /Step 1 of/);
}, { sizes: ['phone'] });

journey('dark mode is remembered', async ({ page }) => {
  await page.goto(origin);
  const toggle = page.getByRole('button', { name: 'Dark mode' });
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
  const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await toggle.click();
  await page.reload();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), light);
});

journey('the page still works when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => { for (const method of ['getItem', 'setItem', 'removeItem']) Storage.prototype[method] = () => { throw new Error('blocked'); }; });
  await openRecipe(page);
  await page.getByRole('button', { name: 'Save', exact: true }).first().click();
  await page.locator('#save-form button').click();
  await waitText(page, '#status', 'this browser is blocking storage');
});
