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

describe("deleting an account", () => {
  it("empties every table with a person's id in it", () => {
    expect(theirs).toContain("assets");
    expect(theirs.filter((name) => !route.includes(`db.delete(${name}).where(eq(${name}.userId, user.id))`))).toEqual([]);
  });
});
