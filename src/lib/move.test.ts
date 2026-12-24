import { beforeAll, describe, expect, it } from "vitest";
import {
  CODE_LENGTH,
  STRETCH_ROUNDS,
  codeFromHash,
  codeInLink,
  isMoveId,
  isSealed,
  makeCode,
  moveKeys,
  readCode,
  seal,
  showCode,
  unseal,
  type MoveKeys,
} from "./move";

describe("move codes", () => {
  it("are eight symbols a person can read out without mixing them up", () => {
    const code = makeCode();
    expect(code).toHaveLength(CODE_LENGTH);
    expect(code).toMatch(/^[2-9A-HJ-NP-Z]{8}$/);
    expect(makeCode(() => new Uint8Array(8))).toBe("22222222");
  });

  it("are read back however they were typed", () => {
    expect(readCode("k7p4-qx2m")).toBe("K7P4QX2M");
    expect(readCode(" K7P4 QX2M ")).toBe("K7P4QX2M");
    expect(showCode("K7P4QX2M")).toBe("K7P4-QX2M");
    // 0, O, 1 and I are never in a code.
    expect(readCode("K7P4-QX0M")).toBeNull();
    expect(readCode("K7P4-QX2")).toBeNull();
  });

  it("stand in the part of an address that a browser never sends", () => {
    const link = new URL(`/ur/my${codeInLink("K7P4QX2M")}`, "https://mizan.example");
    expect(link.pathname + link.search).toBe("/ur/my");
    expect(codeFromHash(link.hash)).toBe("K7P4QX2M");
    // The Menu's own link to this part of the page, and any other, is no code.
    expect(codeFromHash("#move")).toBeNull();
    expect(codeFromHash("#given")).toBeNull();
    expect(codeFromHash("")).toBeNull();
  });
});

describe("sealing", () => {
  const code = "K7P4QX2M";
  let mine: MoveKeys;
  let other: MoveKeys;
  // Slow on purpose, so made once each.
  beforeAll(async () => {
    [mine, other] = await Promise.all([moveKeys(code), moveKeys("K7P4QX2N")]);
  });

  it("opens only with the same code, and the server sees neither code nor figures", async () => {
    const sealed = await seal(mine.key, '{"mizan":1,"data":{"mizan-my-v1":"{}"}}');
    expect(isSealed(sealed)).toBe(true);
    expect(sealed).not.toContain("mizan-my-v1");
    const again = await moveKeys(code); // as the new phone makes them
    expect(await unseal(again.key, sealed)).toBe('{"mizan":1,"data":{"mizan-my-v1":"{}"}}');
    expect(await unseal(other.key, sealed)).toBeNull();
    expect(await unseal(mine.key, "v1.nonsense.here")).toBeNull();
  });

  it("files the copy under a hash of the code, the same on both phones", async () => {
    expect(isMoveId(mine.id)).toBe(true);
    expect((await moveKeys(code)).id).toBe(mine.id);
    expect(other.id).not.toBe(mine.id);
  });

  it("makes trying every code too slow to be worth it", async () => {
    // What the copy is filed under used to be this one hash, tried for every code in about a minute.
    const quick = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`mizan-move-id:${code}`));
    expect(mine.id).not.toBe(Buffer.from(quick).toString("hex"));
    expect(STRETCH_ROUNDS).toBeGreaterThanOrEqual(600_000);
  });

  it("handles a large copy", async () => {
    const big = "x".repeat(200_000);
    expect(await unseal(mine.key, await seal(mine.key, big))).toBe(big);
  });
});
