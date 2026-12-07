import { test, expect } from "@playwright/test";

test("the method lists every change, and a mistake can be reported from it", async ({ page }) => {
  await page.goto("/method");
  await expect(page.getByRole("heading", { name: "Found a mistake?" })).toBeVisible();
  await page.getByRole("link", { name: "Every change, and why" }).click();
  await page.waitForURL("**/method/changes");
  await expect(page.getByRole("heading", { name: "What changed, and why" })).toBeVisible();
  await expect(page.getByText(/52\.5 tola of silver/)).toBeVisible();
  await expect(page.getByText("Not yet reviewed by a scholar").first()).toBeVisible();
  await expect(page.getByText(/No one yet/)).toBeVisible();
  await page.getByRole("link", { name: "Report an answer that looks wrong" }).click();
  await page.waitForURL(/\/report\?kind=wrong/);
  await expect(page.getByRole("radio", { name: "An answer looks wrong" })).toBeChecked();
});
