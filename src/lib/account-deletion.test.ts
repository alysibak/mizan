import { readFileSync } from "node:fs";
import { getTableColumns, is } from "drizzle-orm";
import { SQLiteTable } from "drizzle-orm/sqlite-core";
import { describe, expect, it } from "vitest";
import * as schema from "@/db/schema";

// "Delete my account" removes every row itself, whatever the database does
// about foreign keys, so a new table with a person's id in it must be named
// there too.
const route = readFileSync(new URL("../app/api/account/route.ts", import.meta.url), "utf8");
const theirs = Object.entries(schema)
  .filter(([, table]) => is(table, SQLiteTable) && "userId" in getTableColumns(table))
  .map(([name]) => name);

// The privacy page lists what an account stores. These are its words for each
// table with a person's id in it, so a new table must be told there too.
const page = readFileSync(new URL("../app/privacy/page.tsx", import.meta.url), "utf8").replace(/\s+/g, " ");
const TOLD: Record<string, string> = {
  assets: "holdings and debts",
  liabilities: "holdings and debts",
  givingRecords: "giving records",
  yearSnapshots: "frozen year snapshots",
  figureDays: "What it all came to on each day a figure changed",
  settings: "settings",
  sessions: "random token whose hash is stored on the server",
  oneTimeTokens: "One-time links are stored only as hashes",
  partnerMembers: "Mizan keeps which mosque they belong to",
};

describe("the privacy page", () => {
  it("tells of every table with a person's id in it", () => {
    expect(Object.keys(TOLD).sort()).toEqual([...theirs].sort());
    expect(Object.values(TOLD).filter((words) => !page.includes(words))).toEqual([]);
  });
});

describe("deleting an account", () => {
  it("empties every table with a person's id in it", () => {
    expect(theirs).toContain("assets");
    expect(theirs.filter((name) => !route.includes(`db.delete(${name}).where(eq(${name}.userId, user.id))`))).toEqual([]);
  });
});
