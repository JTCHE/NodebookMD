"use client";

import { List } from "lucide-react";
import { MenuChevron } from "@/components/ui/MenuChevron";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Heading } from "@/lib/markdown/headings";
import { TocList } from "./TocList";
import { UnfoldingMenu } from "@/components/ui/UnfoldingMenu";
import "./FloatingPill.css";

/**
 * The floating pill, top left, once the inline list has scrolled away: the
 * button names the section you are under, and opens a panel of every heading.
 *
 * The pill's left edge sits a padding-width outside the page column so its
 * content lines up on the same vertical axis as everything else on the page —
 * the negative margin is that alignment, not a nudge.
 */
export function FloatingPill({
  headings,
  top,
  active,
  floating,
  gutter,
}: {
  headings: Heading[];
  /** Level of the shallowest heading on the page — depth 0 is measured from it. */
  top: number;
  /** Position of the active heading, not its id — ids repeat. */
  active?: number;
  /** True once the inline list has scrolled out of view; the pill fades in. */
  floating: boolean;
  /** The column in the layer over the scroller (Page.tsx), which the pill rides in. */
  gutter: HTMLElement | null;
}) {
  const floater = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // The panel is open only while both are true, so scrolling back to the
  // inline list closes it without an effect — TableOfContents owns the one
  // intersection observer that drives `floating`.
  const expanded = open && floating;

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!floater.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Open onto the section you are reading: on a long page the active row is
  // usually far below the fold. scrollTop rather than scrollIntoView, which
  // scrolls the ancestors too and would drag the article out from under you.
  useEffect(() => {
    const el = panel.current;
    if (!open || !el) return;
    const row = el.querySelector<HTMLElement>("[aria-current]");
    // Rows are static children of an absolutely positioned panel, so offsetTop
    // is already measured against it.
    if (row) el.scrollTop = row.offsetTop - el.clientHeight / 2 + row.offsetHeight / 2;
  }, [open, active]);

  if (!gutter) return null;
  return createPortal(
    <div
      ref={floater}
      // In the reading column of the layer over the scroller, not fixed to the
      // window: the window has a panel down its left side, and a pill fixed
      // to the window centres itself over that panel instead of over the
      // page. Out of the scroller, so a bounce of the page does not move it.
      // It rides just under the page's bar, with the page's side padding.
      className={`print:hidden @min-toc:hidden absolute inset-x-0 top-[calc(var(--page-bar-height)+0.5rem)] h-0 px-page-x transition-opacity duration-300 ease-out motion-reduce:transition-none ${
        floating ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <div className="flex">
        {/* -ml-[15px] cancels the pill's border and left padding (1px +
            pl-3.5), putting the icon on the page's shared vertical axis. */}
        <UnfoldingMenu
          open={expanded}
          align="left"
          radius="20px"
          className="-ml-[15px]"
          bodyRef={panel}
          // svh, not vh or dvh: 100vh on iOS means the viewport with the
          // address bar hidden, so a panel sized against it runs off the
          // bottom of the screen under Safari's bottom bar. svh is the
          // smallest state — the panel fits with every bar on screen.
          // It ends 1rem above the foot of the window. Everything above it
          // in the column (the bar, its gap and the pill) is zoomed by the
          // text size; the window and the title bar are not.
          bodyStyle={{
            width: "min(20rem, calc(100vw - 3rem))",
            maxHeight: "calc((100svh - var(--spacing-titlebar) - 1rem) / var(--text-zoom, 1) - var(--page-bar-height) - 3rem)",
            overflowY: "auto",
            overscrollBehavior: "contain",
          }}
          head={
            <button
              type="button"
              onClick={(() => setOpen((v) => !v))}
              aria-expanded={expanded}
              aria-label="Table of contents"
              // Open, the pill is the menu's tab: the tab draws its fill.
              className="relative inline-flex max-w-[min(20rem,calc(100vw-3rem))] items-center gap-2 h-10 pl-3.5 pr-3 text-sm font-medium text-foreground border rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 cursor-interactive bg-background border-border shadow-lg shadow-black/10 hover:bg-accent"
            >
              <List className="size-4 shrink-0 text-muted-foreground" />
              {/* Keyed on the section, so each new title animates in on its own. */}
              <span key={active ?? "none"} className="toc-label truncate">
                {(active === undefined ? undefined : headings[active]?.text) ?? "On this page"}
              </span>
              <MenuChevron open={open} className="size-3.5 text-muted-foreground" />
            </button>
          }
        >
          <TocList headings={headings} top={top} active={active} padded onNavigate={() => setOpen(false)} />
        </UnfoldingMenu>
      </div>
    </div>,
    gutter,
  );
}

