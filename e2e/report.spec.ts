import { expect, test } from "@playwright/test";
import { asNewVisitor, asSecondAdmin, breakPages } from "./helpers";

test("anyone can report a problem from the Menu, in their language, and the admin reads it", async ({ page }) => {
  await asNewVisitor(page);
  await page.goto("/ur/what-counts");
  await page.getByRole("button", { name: "مینو" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "مسئلہ بتائیں" }).click();
  await expect(page).toHaveURL(/\/ur\/report\?from=%2Fur%2Fwhat-counts$/);
  await expect(page.getByText("/ur/what-counts")).toBeVisible();
  await page.getByLabel("سمجھنا مشکل ہے").check();
  await page.fill("#problem-note", "سونے والا قدم سمجھ نہیں آیا");
  await page.getByRole("button", { name: "بھیجیں" }).click();
  await expect(page.getByText("شکریہ۔ ہم اسے دیکھیں گے۔")).toBeVisible();

  // The operator sees it, with where it happened and its language.
  const admin = await (await page.context().browser()!.newContext()).newPage();
  await asSecondAdmin(admin);
  await admin.goto("/admin/feedback");
  const item = admin.getByRole("listitem").filter({ hasText: "سونے والا قدم سمجھ نہیں آیا" });
  await expect(item).toContainText("Hard to understand");
  await expect(item).toContainText("/ur/what-counts");
  await expect(item).toContainText("اردو");
  await item.getByRole("button", { name: "Done" }).click();
  await expect(admin.getByRole("listitem").filter({ hasText: "سونے والا قدم" })).toContainText("done");
});

test("what a person reports stays in sight, however many pages break after it", async ({ page }) => {
  await asNewVisitor(page);
  await page.goto("/report?kind=wrong&from=/farm");
  await page.fill("#problem-note", "The watered crops are counted at the wrong rate");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Thank you. We will look at it.")).toBeVisible();
  await breakPages(120);

  await asSecondAdmin(page);
  await page.goto("/admin/feedback");
  await expect(page.getByRole("heading", { name: /^Problems reported \(1\d\d open\)$/ })).toBeVisible();
  await expect(page.getByText("The watered crops are counted at the wrong rate")).toBeVisible();
  await expect(page.getByText(/^The first 100 are shown\./)).toBeVisible();
});
