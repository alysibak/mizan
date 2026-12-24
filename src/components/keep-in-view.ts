/**
 * An open menu's list, kept on the screen. At large text the list can be
 * wider than the room beside its button (in setup the header wraps and the
 * button starts a line), and would hang off the edge; this moves it back in.
 */
export function keepListInView(menu: HTMLDetailsElement): void {
  const list = menu.querySelector<HTMLElement>(":scope > ul");
  if (!list) return;
  list.style.translate = "";
  if (!menu.open) return;
  const box = list.getBoundingClientRect();
  const room = document.documentElement.clientWidth;
  const edge = 8;
  const shift = box.left < edge ? edge - box.left : box.right > room - edge ? room - edge - box.right : 0;
  if (shift) list.style.translate = `${Math.round(shift)}px 0`;
}
