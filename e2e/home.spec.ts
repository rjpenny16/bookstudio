import { expect, test, type Page } from "@playwright/test";

/** The bright color the whole studio is mixed from. */
const dye = (page: Page) => page.evaluate(() => document.documentElement.style.getPropertyValue("--dye"));

test("the book you name comes off the shelf and colors the studio", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const shelf = page.getByRole("group", { name: "Kinds of book" });
  const spine = (name: string) => shelf.getByRole("button", { name, exact: true });
  await expect(shelf.getByRole("button")).toHaveCount(20);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Make a kids’ coloring book");
  await expect(spine("Kids' coloring book")).toHaveAttribute("aria-pressed", "true");
  const first = await dye(page);

  // Typing the name of another kind is the same as taking it off the shelf.
  const about = page.getByLabel("What is the book about?");
  await about.fill("large print sudoku");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Make a sudoku book");
  await expect(spine("Sudoku")).toHaveAttribute("aria-pressed", "true");
  await expect(spine("Kids' coloring book")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("img", { name: /^Sample cover and page/ }).locator("img")).toHaveCount(2);
  const sudoku = await dye(page);
  expect(sudoku).not.toBe(first);

  // Taking another one down starts a fresh sentence.
  await spine("Log book").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Make a log book");
  await expect(about).toHaveValue("");
  const log = await dye(page);
  expect(log).not.toBe(sudoku);

  // Pages with no book of their own keep the last color, from the first paint on.
  await page.route("**/_next/static/**/*.js", (r) => r.abort());
  await page.goto("/tools");
  expect(await dye(page)).toBe(log);
  expect(errors).toEqual([]);
});

test("with nothing typed, the example in the sentence is the book you get", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Tracing workbook" }).click();
  await expect(page.getByLabel("What is the book about?")).toHaveAttribute("placeholder", "letters");
  await page.getByRole("button", { name: "Create my book" }).click();
  await expect(page).toHaveURL(/\/projects\/prj_[^#]+#review/, { timeout: 90_000 });
  await expect(page.locator(".ws-title")).toHaveText(/letter/i);
  await expect(page.locator(".ws-title")).toHaveText(/trac/i);
});

test("the book stands beside or above the sentence at every width, never over it", async ({ page }) => {
  // Reduced motion: the book is where it belongs from the start.
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1920, 1100, 861, 768, 701, 700, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const book = (await page.locator(".book-page").boundingBox())!;
    const cover = (await page.locator(".book-cover").boundingBox())!;
    const form = (await page.getByRole("form", { name: "Make a book" }).boundingBox())!;
    const apart = (b: typeof book) => b.x >= form.x + form.width || b.y + b.height <= form.y + 1;
    expect(apart(book) && apart(cover), `${width}px`).toBe(true);
    expect(cover.width, `${width}px`).toBeGreaterThan(120);
    expect(await page.evaluate(() => document.scrollingElement!.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBeLessThanOrEqual(0);
  }
});

test("a click made before the page is ready waits instead of being lost", async ({ page }) => {
  let send = () => {};
  const held = new Promise<void>((r) => (send = r));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/new", { waitUntil: "commit" });
  const create = page.getByRole("button", { name: "Create book" });
  await expect(create).toBeDisabled();
  await expect(page.getByLabel("Working title")).not.toBeEditable();
  send();
  await page.getByLabel("Working title").fill("Early bird");
  await create.click();
  await expect(page).toHaveURL(/\/projects\/prj_/);
  await expect(page.locator(".ws-title")).toHaveText("Early bird");
});
