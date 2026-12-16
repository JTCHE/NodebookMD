import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { FOLD_ROWS, OPEN_LOOK } from "@/components/ui/UnfoldingSurface";

/**
 * A drop-down that unfolds from its button, as the search field and the
 * version picker do (UnfoldingSurface), for a button narrower than its menu.
 * The button stays where it is, in the page's flow. Open, a panel grows out
 * of the button's box to the width of the rows, flush to the button's right
 * edge, and lifts the button into its top row.
 *
 * Closed, the panel is clipped to the button's box and has no look of its
 * own, so the button is all that shows.
 */
export function UnfoldingMenu({
  open,
  head,
  children,
  containerRef,
  onKeyDown,
  className,
}: {
  open: boolean;
  /** The button. It keeps its own closed look. */
  head: ReactNode;
  /** The rows. They stay mounted while the panel closes. */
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

  // The panel's border sits 1px outside the button on the top and the right,
  // so the button lies inside it. Closed, the clip is the button's box.
  // The corner is the menu's (lib/ui/menu): item corner, padding and border,
  // so the rows' corners nest in it.
  const closedClip = `inset(0 0 calc(100% - ${box.height + 1}px) calc(100% - ${box.width + 1}px) round 11px)`;

  return (
    <div
      ref={containerRef}
      onKeyDown={onKeyDown}
      // Its own stacking context, lifted over the page while open, and
      // until the fold has put the panel away.
      className={cn(
        "relative isolate inline-flex",
        open ? "z-30" : "z-0 [transition:z-index_0s_linear_var(--duration-base)]",
        className,
      )}
    >
      <div ref={headBox} className="relative z-10 flex">
        {head}
      </div>
      <div
        data-open={open}
        style={{ clipPath: open ? "inset(-2rem round 11px)" : closedClip }}
        className={cn(
          "absolute -top-px -right-px w-max min-w-[calc(100%+2px)] rounded-[11px] border border-transparent [corner-shape:squircle]",
          "transition-[clip-path,background-color,box-shadow] duration-(--duration-base) ease-out-quint motion-reduce:transition-none",
          !open && "pointer-events-none",
          OPEN_LOOK,
        )}
      >
        <div style={{ height: box.height }} />
        <div inert={!open} className={cn(FOLD_ROWS, open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
          <div className="fold-fade min-h-0 overflow-clip">
            <div className="border-t border-hairline p-1">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
