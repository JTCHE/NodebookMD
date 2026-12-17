import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { FOLD_ROWS } from "@/components/ui/UnfoldingSurface";

/**
 * A drop-down that unfolds from its button, as the search field and the
 * version picker do (UnfoldingSurface), for a button narrower than its menu.
 * The button stays where it is, in the page's flow. Open, it becomes a tab
 * of its own size, and the menu unfolds under it, flush to one of its edges.
 * The tab stands on the menu on a concave foot, as a tab of the tab bar
 * stands on the page, so the two read as one shape (globals.css,
 * `.unfolding-menu`).
 *
 * Closed, there is nothing but the button.
 */
export function UnfoldingMenu({
  open,
  head,
  children,
  containerRef,
  onKeyDown,
  className,
  align = "right",
  radius = "var(--radius-lg)",
  bodyRef,
  bodyStyle,
}: {
  open: boolean;
  /** Which edge of the button the menu is flush to. */
  align?: "left" | "right";
  /** The button's corner, which the tab's top corners take. */
  radius?: string;
  /** The box that holds the rows, for a caller that scrolls it. */
  bodyRef?: RefObject<HTMLDivElement | null>;
  bodyStyle?: CSSProperties;
  /** The button. It keeps its own closed look; open, the tab is its fill
      (`.unfolding-menu-head` in globals.css). */
  head: ReactNode;
  /** The rows. They stay mounted while the menu closes. */
  children: ReactNode;
  /** The whole control: a press outside it closes the menu (useMenu). */
  containerRef?: RefObject<HTMLDivElement | null>;
  onKeyDown?: (event: KeyboardEvent) => void;
  className?: string;
}) {
  const headBox = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = headBox.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setBox({ width: element.offsetWidth, height: element.offsetHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      onKeyDown={onKeyDown}
      // Its own stacking context, lifted over the page while open, and
      // until the fold has put the menu away.
      className={cn(
        "relative isolate inline-flex",
        open ? "z-30" : "z-0 [transition:z-index_0s_linear_var(--duration-base)]",
        className,
      )}
    >
      <div ref={headBox} data-open={open} className="unfolding-menu-head relative z-10 flex">
        {head}
      </div>
      <div
        data-open={open}
        data-align={align}
        className={cn("unfolding-menu absolute top-0 w-max", align === "right" ? "right-0" : "left-0", !open && "pointer-events-none")}
        style={{ "--tab-width": `${box.width}px`, "--tab-height": `${box.height}px`, "--tab-radius": radius } as CSSProperties}
      >
        <div className="unfolding-menu-tab" />
        {/* The fill folds open; inside it the rows wipe in at the moving edge
            (`fold-fade`), as in UnfoldingSurface. */}
        <div inert={!open} className={cn(FOLD_ROWS, "unfolding-menu-body", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
          <div className="fold-fade min-h-0 overflow-clip">
            <div ref={bodyRef} style={bodyStyle} className="p-1">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
