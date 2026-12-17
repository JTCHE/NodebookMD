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
  bodyRef,
  bodyStyle,
}: {
  open: boolean;
  /** Which edge of the button the menu is flush to. */
  align?: "left" | "right";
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
  const foldBox = useRef<HTMLDivElement>(null);
  // The button gives its fill to the tab at once on open, and takes it back
  // only when the fold has closed, as the tab fades: no seam between them.
  const [headOpen, setHeadOpen] = useState(open);
  useLayoutEffect(() => {
    if (open) {
      setHeadOpen(true);
      return;
    }
    const fold = foldBox.current;
    if (!fold || parseFloat(getComputedStyle(fold).transitionDuration) === 0) {
      setHeadOpen(false);
      return;
    }
    const settle = (event: TransitionEvent) => {
      if (event.target === fold) setHeadOpen(false);
    };
    fold.addEventListener("transitionend", settle);
    return () => fold.removeEventListener("transitionend", settle);
  }, [open]);
  // The tab takes the button's size, corner and corner shape, so closed it is
  // the button's exact outline.
  const [box, setBox] = useState({ width: 0, height: 0, radius: 0, shape: "round" });
  useLayoutEffect(() => {
    const element = headBox.current;
    if (!element) return;
    const measure = () => {
      const style = getComputedStyle(element.firstElementChild ?? element);
      const height = element.offsetHeight;
      setBox({
        width: element.offsetWidth,
        height,
        radius: Math.min(parseFloat(style.borderTopLeftRadius) || 0, height / 2),
        shape: style.getPropertyValue("corner-shape") || "round",
      });
    };
    const observer = new ResizeObserver(measure);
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
      <div ref={headBox} data-open={open || headOpen} className="unfolding-menu-head relative z-10 flex">
        {head}
      </div>
      <div
        data-open={open}
        data-align={align}
        className={cn("unfolding-menu absolute top-0 w-max", align === "right" ? "right-0" : "left-0", !open && "pointer-events-none")}
        style={{ "--tab-width": `${box.width}px`, "--tab-height": `${box.height}px`, "--tab-radius": `${box.radius}px`, "--tab-corner-shape": box.shape } as CSSProperties}
      >
        <div className="unfolding-menu-tab" />
        {/* The fill folds open; inside it the rows wipe in at the moving edge
            (`fold-fade`), as in UnfoldingSurface. */}
        <div ref={foldBox} inert={!open} className={cn(FOLD_ROWS, "unfolding-menu-body", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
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
