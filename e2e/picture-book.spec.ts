import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("pick a coloring book on the home page, review it, and get every answer and file for KDP", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // A kind, then an idea. The form fills itself in.
  await page.goto("/");
  await page.getByRole("button", { name: /^Kids' coloring book/ }).click();
  const idea = page.getByRole("button", { name: "ocean animals coloring book" });
  await idea.click();
  await expect(idea).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("What is the book about?")).toHaveValue("ocean animals coloring book");
  await expect(page.getByLabel("Who is it for?")).toHaveValue(/kids/i);
  await page.getByRole("button", { name: "Create my book" }).click();
  await expect(page).toHaveURL(/\/projects\/prj_[^#]+#review/, { timeout: 90_000 });

  // The drawings make KDP's AI question a "yes" until the publisher says otherwise.
  await expect(page.getByText(/built-in drawings/).first()).toBeVisible();

  // The upload page says what is still open, and where to settle it.
  await page.getByRole("tab", { name: "Upload to KDP" }).click();
  const details = page.getByRole("region", { name: /Paperback Details/ });
  await expect(details.getByText("Minimum 4, maximum 8")).toBeVisible();
  await expect(details.getByText("Children's Books > Activities, Crafts & Games > Coloring Books")).toBeVisible();
  await expect(details.getByText(/Grown-Ups/)).toHaveCount(0);
  const content = page.getByRole("region", { name: /Paperback Content/ });
  await expect(content.getByText("Get a free KDP ISBN")).toBeVisible();
  await content.getByRole("button", { name: "Go to Review" }).click();
  await page.locator("#confirm-disclosure").check();
  await page.getByRole("tab", { name: "Upload to KDP" }).click();
  await expect(page.getByText("You haven't confirmed the AI answers yet.")).toHaveCount(0);
  await expect(page.getByText("Many AI-generated images")).toBeVisible();

  // Copying an answer puts it on the clipboard and ticks it off, also after a reload.
  await details.getByRole("button", { name: "Copy Book title" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Ocean Animals Coloring Book");
  await expect(details.getByRole("checkbox", { name: "Book title: done on KDP" })).toBeChecked();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("tab", { name: "Upload to KDP" }).click();
  await expect(details.getByRole("checkbox", { name: "Book title: done on KDP" })).toBeChecked();

  // The two files KDP asks for, made on the spot.
  const get = async (name: string) => {
    const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name }).click()]);
    return readFile((await d.path())!);
  };
  const interior = await PDFDocument.load(await get("Download interior.pdf"));
  expect(interior.getPageCount()).toBe(90);
  expect(interior.getPage(2).getSize()).toEqual({ width: 612, height: 792 });
  const cover = await PDFDocument.load(await get("Download cover.pdf"));
  expect(cover.getPageCount()).toBe(1);
  // Two 8.5 in covers, the spine and the bleed.
  expect(cover.getPage(0).getWidth()).toBeGreaterThan(2 * 612 + 18);

  // Or everything at once, with the same answers as a text file.
  const zip = await JSZip.loadAsync(await get("Download everything (.zip)"));
  const answers = await zip.file("kdp-fields.txt")!.async("string");
  expect(answers).toContain("Book title: Ocean Animals Coloring Book");
  expect(answers).toContain("Minimum 4, maximum 8");
  expect(errors).toEqual([]);
});
