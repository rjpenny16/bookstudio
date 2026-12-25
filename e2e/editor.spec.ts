import { expect, test } from "@playwright/test";

test("the editor says so while the page is still being drawn", async ({ page }) => {
  let send = () => {};
  const held = new Promise<void>((r) => (send = r));
  await page.route("**/fonts/*.ttf", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/new", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Working title").fill("Slow fonts");
  await page.getByRole("button", { name: "Create book" }).click();
  const canvas = page.locator(".canvas-wrap");
  await expect(canvas).toHaveAttribute("aria-busy", "true");
  await expect(canvas.locator(".spinner")).toBeVisible();
  send();
  await expect(canvas).toHaveAttribute("aria-busy", "false");
  await expect(canvas.locator(".spinner")).toHaveCount(0);
});

test("a line is moved by dragging its middle, and keeps its length", async ({ page }) => {
  await page.goto("/new");
  await page.getByLabel("Working title").fill("Line test");
  await page.getByRole("button", { name: "Create book" }).click();
  await expect(page.locator("canvas").first()).toBeVisible();

  // Across the middle of the 6 x 9 in page, so the line's middle is the middle of the canvas.
  await page.getByRole("button", { name: "+ Line", exact: true }).click();
  const field = (name: string) => page.getByRole("spinbutton", { name: new RegExp(`^${name}(\\b|$)`) }).first();
  for (const [name, value] of [["X", "2"], ["Y", "4.5"], ["Δ X", "2"], ["Δ Y", "0"]]) {
    await field(name).fill(value);
    await field(name).blur();
  }

  // Nothing is on the canvas until the fonts have loaded, which takes a while on a busy machine.
  await expect(page.locator(".canvas-wrap")).toHaveAttribute("aria-busy", "false");
  const box = (await page.locator(".canvas-wrap").boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 30, y + 20, { steps: 4 });
  await page.mouse.move(x + 60, y + 40, { steps: 4 });
  await page.mouse.up();

  await expect.poll(async () => Number(await field("X").inputValue())).toBeGreaterThan(2.2);
  expect(Number(await field("Y").inputValue())).toBeGreaterThan(4.6);
  expect(Number(await field("Δ X").inputValue())).toBeCloseTo(2, 2);
  expect(Number(await field("Δ Y").inputValue())).toBeCloseTo(0, 2);
});
