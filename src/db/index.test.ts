import { spawn } from "child_process";
import { mkdtempSync, rmSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/** Another program with the file open for reading, as a backup has it: says so, then lets go after a while. */
const READER = `
  const { createClient } = require("@libsql/client");
  (async () => {
    const client = createClient({ url: process.argv[1] });
    const reading = await client.transaction("read");
    await reading.execute("select * from saves");
    console.log("reading");
    setTimeout(() => { reading.close(); client.close(); }, 300);
  })();
`;

describe("a database kept in a file", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "mizan-db-"));
  const url = `file:${path.join(dir, "mizan.db")}`;

  beforeAll(() => {
    vi.stubEnv("DATABASE_URL", url);
    vi.stubEnv("DATABASE_AUTH_TOKEN", "");
    vi.stubEnv("TURSO_AUTH_TOKEN", "");
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  });

  it("waits for another program that has the file open, rather than refuse to save", async () => {
    const { db } = await import("./index");
    await db.run(sql`create table saves (n integer)`);
    await db.run(sql`insert into saves values (1)`);

    const other = spawn(process.execPath, ["-e", READER, url], { stdio: ["ignore", "pipe", "inherit"] });
    const gone = new Promise((done) => other.once("exit", done));
    await new Promise((ready) => other.stdout.once("data", ready));

    await db.run(sql`insert into saves values (2)`);
    expect(await db.all(sql`select n from saves order by n`)).toEqual([{ n: 1 }, { n: 2 }]);
    await gone;
  });
});
