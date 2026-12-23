import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// With Docker, a line in .env does nothing until docker-compose.yml hands it
// to the container, and to the build where the static pages use it. The list
// in the README is what people go by, so each setting in it must arrive.
const file = (name: string) => readFileSync(new URL(`../../${name}`, import.meta.url), "utf8");

const settings = file("README.md")
  .split("\n")
  .filter((line) => /^\| `[A-Z]/.test(line))
  .flatMap((line) =>
    [...line.split("|")[1].matchAll(/`([A-Z0-9_]+)`/g)].map((m) => ({
      name: m[1],
      atBuild: line.includes("Build time"),
    })),
  );
// The database is the volume's, the port is the host's, and the outboxes are for development.
const NOT_FOR_DOCKER = ["DATABASE_URL", "DATABASE_AUTH_TOKEN", "PORT", "EMAIL_OUTBOX_FILE", "PUSH_OUTBOX_FILE"];
const wanted = settings.filter((s) => !NOT_FOR_DOCKER.includes(s.name));

const [build, run] = file("docker-compose.yml").split("    environment:");
const handedOn = (part: string) => [...part.matchAll(/^ +([A-Z0-9_]+): \$\{\1:-\}$/gm)].map((m) => m[1]);
const dockerfile = file("Dockerfile");

describe("the settings in the README", () => {
  it("are all found", () => {
    expect(wanted.length).toBeGreaterThan(20);
    expect(wanted.filter((s) => s.atBuild).length).toBeGreaterThan(5);
  });

  it("reach the container", () => {
    // Next writes NEXT_PUBLIC_ ones into the pages, and nothing reads them after.
    const names = wanted.map((s) => s.name).filter((name) => !name.startsWith("NEXT_PUBLIC_"));
    expect(names.filter((name) => !handedOn(run).includes(name))).toEqual([]);
  });

  it("reach the build where the static pages use them", () => {
    const names = wanted.filter((s) => s.atBuild).map((s) => s.name);
    expect(names.filter((name) => !handedOn(build).includes(name))).toEqual([]);
    expect(names.filter((name) => !dockerfile.includes(`ARG ${name}=""\n`))).toEqual([]);
    expect(names.filter((name) => !dockerfile.includes(`${name}="$${name}"`))).toEqual([]);
  });

  it("are all in .env.example", () => {
    const example = file(".env.example");
    expect(settings.map((s) => s.name).filter((name) => !new RegExp(`^(# )?${name}=`, "m").test(example))).toEqual([]);
  });
});
