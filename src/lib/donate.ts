// Where gifts to keep Mizan going are taken: the operator's own page,
// LaunchGood, Donorbox or the like. Set DONATE_URL once there is somewhere
// that can take them (an entity, or a fiscal sponsor); until then there is no
// donation page and no link to one.

/** The donation address, if one is set and is a plain https link. */
export function donateUrl(): string | null {
  const raw = process.env.DONATE_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
