import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The open look of every unfolding surface: a panel lifted off the page. */
export const OPEN_LOOK = cn(
  "data-[open=true]:bg-popover data-[open=true]:shadow-pane data-[open=true]:border-hairline",
  "dark:data-[open=true]:bg-popover dark:data-[open=true]:border-hairline dark:data-[open=true]:inset-shadow-none",
);

/** The fold the rows open in: a grid row that goes from nothing to its
    content's height is the one way to animate to a height nobody stated.
    Fast, and the rows take a press from the first frame. */
export const FOLD_ROWS =
  "grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows] duration-(--duration-base) ease-out-quint motion-reduce:transition-none";

/**
 * One surface that unfolds: a head that stays, and under it rows that fold
 * out over the page below. Closed, it has the look its caller gives it. Open,
 * it lifts to a panel. The search field and the version picker are both
 * this, so the two open and close the same way. A button narrower than its
 * menu unfolds the same way through UnfoldingMenu.
 *
 * The surface is absolute: the caller's box keeps the height of the head, so
 * nothing under it moves.
 */
export function UnfoldingSurface({
  open,
  head,
  children,
  className,
}: {
  open: boolean;
  head: ReactNode;
  /** The rows. They stay mounted while the surface closes, so the caller
      can keep them filled until the fold has put them away. */
  children: ReactNode;
  /** The closed look and the radius. */
  className?: string;
}) {
  return (
    <div
      data-open={open}
      className={cn(
        "absolute inset-x-0 top-0 isolate overflow-hidden",
        "transition-[background-color,box-shadow] duration-(--duration-base) ease-out-quint motion-reduce:transition-none",
        className,
        OPEN_LOOK,
      )}
    >
      {head}
      <div inert={!open} className={cn(FOLD_ROWS, open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        {/* While it folds, the rows fade out at the moving edge; a hard cut
            there would slice a row in two. See `fold-fade` in globals.css. */}
        <div className="fold-fade min-h-0 overflow-clip">
          <div className="border-t border-hairline">{children}</div>
        </div>
      </div>
    </div>
  );
}
