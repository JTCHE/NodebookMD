/**
 * The drop-down menu of the page header: its look and its keys, in one place,
 * so the page actions and the node version list cannot drift apart.
 */
import { useEffect, useRef, useState } from "react";
import { ROW_INTERACTION } from "./interactive";

/** The surface of the right-click menus. A drop-down unfolds from its button
    instead (UnfoldingMenu).
    Corner = item corner (md, 6px) + padding (4px) + border (1px), so the corners nest. */
export const MENU_SURFACE =
  "rounded-[11px] [corner-shape:squircle] border border-hairline bg-raised p-1 shadow-xl shadow-black/10 pop-in";

/** The hover of a row on a menu or an unfolded panel. In dark the panel is
    already a lifted shade (neutral-100), so a hovered row goes two steps
    lighter: one step is the panel's own colour, and shows nothing. */
export const PANEL_ROW_HOVER = "dark:pointer-hover:bg-neutral-300 dark:focus-visible:bg-neutral-300";

export const MENU_ITEM =
  "flex w-full items-center gap-2.5 rounded-md [corner-shape:squircle] px-sm py-[7px] text-left text-row text-neutral-800 " + ROW_INTERACTION +
  " " + PANEL_ROW_HOVER;

export const MENU_ICON = "size-3.5 shrink-0 text-neutral-500";

/** A row the keys move through. `data-menu-item` marks a row that is a link, not a menu item (the table of contents). */
const ITEMS = "[role=menuitem], [role=option], [data-menu-item]";

/**
 * The menu opens with the focus on the chosen item, or on the first, and
 * closes on a click outside it or on Escape, which gives the focus back to the
 * button that opened it. The focus waits one frame: the click that opened the
 * menu focuses the button after this effect has run.
 *
 * `onKeyDown` goes on the whole control, not the menu, so the keys also work
 * while the focus is still on the button.
 */
export function useMenu() {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const list = menu.current;
      // preventScroll: the caller puts the chosen row in view itself, inside
      // the menu, and the page under it must not move.
      (list?.querySelector<HTMLElement>("[aria-selected=true], [aria-current]") ?? list?.querySelector<HTMLElement>(ITEMS))?.focus({ preventScroll: true });
    });
    const outside = (event: MouseEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    // One lit row: the pointer takes the focus to the row under it, and ends
    // the keys' hold on the highlight (see `[data-menu-keys]` in globals.css).
    // The browser also sends a move when the page changes under a still
    // pointer; only a real move counts.
    let last = "";
    const point = (event: PointerEvent) => {
      const control = container.current;
      const at = `${event.screenX},${event.screenY}`;
      if (!control || at === last) return;
      const first = last === "";
      last = at;
      if (first) return;
      delete control.dataset.menuKeys;
      const row = (event.target as Element).closest<HTMLElement>(ITEMS);
      if (row && row !== document.activeElement && menu.current?.contains(row)) row.focus({ preventScroll: true });
    };
    // While the keys move, the row under a still pointer gives up its hover.
    // Caught before any handler: a list may handle its own arrows (MenuList).
    const keys = (event: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) container.current?.setAttribute("data-menu-keys", "");
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("pointermove", point);
    document.addEventListener("keydown", keys, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("pointermove", point);
      document.removeEventListener("keydown", keys, true);
      delete container.current?.dataset.menuKeys;
    };
  }, [open]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (!open) {
      // A menu button opens on an arrow, as on a click.
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    const items = [...(menu.current?.querySelectorAll<HTMLElement>(ITEMS) ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      items[(at + step + items.length) % items.length]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      items.at(event.key === "Home" ? 0 : -1)?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  return { open, setOpen, container, menu, trigger, onKeyDown };
}

/** Words too small to name an item by. */
const MINOR = new Set(["a", "an", "as", "at", "in", "of", "on", "the", "to"]);

/**
 * The letter that runs each item of a menu, as its place in the label, or -1.
 *
 * A word's first letter says the most, so every item tries the first letter of
 * each of its words before any other letter, one round at a time: "Copy link"
 * takes L, the start of its second word, rather than the O of "Copy". Within a
 * round the item with the fewest words goes first, because the shorter label
 * is the plain action — "Copy" gets C before "Copy link address" can.
 */
// ponytail: greedy rounds, not an optimal match; a menu of ten items needs no more.
export function accelerators(labels: string[]): number[] {
  const tries = labels.map((label) => {
    const words = [...label.matchAll(/[A-Za-z][A-Za-z.]*/g)].filter((word) => !MINOR.has(word[0].toLowerCase()));
    const starts = words.map((word) => word.index);
    // Then the other letters, the last word first — it is the one that tells
    // two items apart — and consonants before vowels.
    const rest = words
      .toReversed()
      .flatMap((word) => [...word[0]].map((letter, i) => ({ letter, at: word.index + i })).slice(1))
      .filter(({ letter }) => /[a-z]/i.test(letter))
      .sort((a, b) => Number(/[aeiouy]/i.test(a.letter)) - Number(/[aeiouy]/i.test(b.letter)))
      .map(({ at }) => at);
    return { words: words.length, order: [...starts, ...rest] };
  });
  const taken = new Set<string>();
  const found = labels.map(() => -1);
  const byLength = labels.map((_, i) => i).sort((a, b) => tries[a].words - tries[b].words);
  const rounds = Math.max(0, ...tries.map((t) => t.order.length));
  for (let round = 0; round < rounds; round++) {
    for (const i of byLength) {
      const at = tries[i].order[round];
      if (found[i] >= 0 || at === undefined) continue;
      const letter = labels[i][at].toLowerCase();
      if (taken.has(letter)) continue;
      taken.add(letter);
      found[i] = at;
    }
  }
  return found;
}
