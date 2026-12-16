/**
 * One row of the sidebar. There is only one.
 *
 * A group header, a node context, a page and the Recents row are the same
 * object at different depths: the same height, the same padding, the same
 * arrow slot, the same mark slot, the same number on the right. Anything a
 * caller wants to change is a prop, never a second set of numbers — two row
 * shapes is what made the panel read as several components stacked up.
 *
 * State is carried by COLOUR, not by weight. A row that goes bold when it is
 * selected re-flows its own text and shifts everything beside it, so the ramp
 * is: quiet when idle, brighter under the pointer, and settled in between when
 * it is the row you are on. Only a group header is bold, and it is bold in
 * every state.
 */
import { Link } from "react-router";
import { cn } from "@/lib/utils";
import { warm } from "@/lib/pages";
import { Icons } from "@/lib/ui/icons";
import DocIconClient from "@/components/docs/markdown/DocIconClient";
import { useRowTip } from "@/components/docs/Tooltip";

/** `back` is the row that leaves a branch: the arrow points the other way and
    the row reads as the level above, not as a thing to open. */
export type RowDisclosure = "expanded" | "collapsed" | "back" | "none";

export interface SidebarRowProps {
  label: string;
  /** Icon path inside `icons.zip`. Without one the row draws the page mark.
      Leave it off entirely for a row that carries no mark at all. */
  icon?: string | null;
  /** A mark drawn by the app rather than read from the help — the group
      glyphs, a clock. Takes the icon slot, so both cannot be given. `null`
      holds the slot open and draws nothing, for a row that carries no mark but
      still has to keep its name on the axis of the rows around it. */
  mark?: React.ReactNode;
  disclosure?: RowDisclosure;
  /** The branch opens above the row (Recents, at the foot of the panel), so
      the open arrow points up, to where its rows are. */
  opensUp?: boolean;
  /** Draw the arrow only under the pointer. A branch row inside an open group
      already reads as a thing to open from its place in the list, and twenty
      arrows down the left of the panel are a column of noise. */
  quietDisclosure?: boolean;
  /** Shown right-aligned: how many pages are under this row. */
  count?: number;
  selected?: boolean;
  /** A group header — bold in every state, because it names a place. */
  header?: boolean;
  /** A header whose branch is open. Draws the raised chip, the same one a
      selected page row draws. */
  active?: boolean;
  onClick?: () => void;
  /** Fired once the pointer rests over a row that opens a branch, ahead of
      the click: warms the icons of what the click would reveal. */
  onPointerEnter?: () => void;
  /** A kept page, marked where it is read from. The flag hangs off the left
      of the row rather than taking a column, so the marks of kept and unkept
      pages stay on one axis. */
  kept?: boolean;
  /** An app path, for a row that opens a page. A row with one is a link and
      not a button, so it drags, opens in place, and reads as a destination. */
  to?: string;
  className?: string;
  /** For the one thing a class cannot state: an indent worked out from depth. */
  style?: React.CSSProperties;
  /** A row outside the tree, as in Settings: no arrow or flag slot, so its
      mark stands on the axis of the title above the list. */
  bare?: boolean;
}

/** The whole name as the native tooltip, but only when the panel cuts it
    short: a name that shows whole needs no second copy of itself. */
function titleIfCut(event: React.PointerEvent<HTMLElement>, label: string) {
  const text = event.currentTarget.querySelector<HTMLElement>("[data-label]");
  event.currentTarget.title = text && text.scrollWidth > text.clientWidth ? label : "";
}

export function SidebarRow({
  label,
  icon,
  mark,
  disclosure = "none",
  quietDisclosure = false,
  opensUp = false,
  count,
  kept = false,
  selected = false,
  header = false,
  active = false,
  onClick,
  onPointerEnter,
  to,
  className,
  style,
  bare = false,
}: SidebarRowProps) {
  const Disclosure =
    disclosure === "expanded" ? Icons.expanded : disclosure === "back" ? Icons.back : Icons.collapsed;
  // What stands in where the help ships no icon. A row that opens holds pages,
  // so the page glyph would say the row IS a page.
  const opens = disclosure === "expanded" || disclosure === "collapsed";
  const Stand = opens ? Icons.section : Icons.page;
  const raised = selected || active;
  // A page row names its page the way a link in the page does: the panel
  // cuts long names short, and the tooltip gives the whole name and what the
  // page is about.
  const { anchorRef, pointer, tip } = useRowTip<HTMLAnchorElement>((to ?? "").replace(/^\/+/, ""), "right");

  // A row is a link when it names a page and a button when it opens a branch.
  // The two take different props, so the shared part is the class and the
  // children, and only the element around them changes.
  const shared = {
    "aria-expanded":
      disclosure === "expanded" || disclosure === "collapsed" ? disclosure === "expanded" : undefined,
    "aria-current": selected ? ("page" as const) : undefined,
    style,
    className: cn(
      // shrink-0: a row sits in flex lists of both kinds — the windowed tree,
      // and a plain flex column (Recents) that can hold more rows than its own
      // max-height. Flexbox shrinks a child below its stated height to fit a
      // box like that unless told not to, which is what squeezed every Recents
      // row down to its text's own line-height.
      "relative flex h-row w-full shrink-0 cursor-interactive items-center gap-sm rounded-md px-sm text-left",
      "transition-colors duration-(--duration-fast) motion-reduce:transition-none",
      // The row you are on is a chip lifted off the panel, not a tinted band:
      // the panel is already a shade of the page, so a tint would have to be
      // darker than the page to read at all.
      // The chip rests a step under full white, so a hover on it goes one
      // step lighter, never darker.
      // Hover is a tint of the panel, never the chip: a hovered row must not
      // read as a second row you are on.
      raised ? "bg-raised/60 shadow-chip ring-1 ring-inset ring-foreground/[0.14] pointer-hover:bg-raised dark:bg-neutral-300 dark:ring-0 dark:pointer-hover:bg-neutral-300 dark:pointer-hover:brightness-125" : "pointer-hover:bg-foreground/[0.035] dark:pointer-hover:bg-foreground/[0.045]",
      // Focus is an accent ring inside the row's own shape: plain to see,
      // and never mistaken for hover or the chip.
      "focus-ring",
      className,
    ),
  };

  const content = (
    <>
      {bare || disclosure === "none" ? null : (
        // The arrow sits in a slot as wide as a mark, so its centre stands on
        // the icon column of the rows above and below.
        <span className="grid size-icon shrink-0 place-items-center" aria-hidden="true">
          <Disclosure
            className={cn(
              "size-glyph",
              // One ink for both directions: the turn of the arrow says open or closed.
              "text-neutral-600",
              opensUp && disclosure === "expanded" && "rotate-180",
              quietDisclosure &&
                "opacity-0 transition-opacity duration-(--duration-fast) group-hover:opacity-100 motion-reduce:transition-none",
            )}
          />
        </span>
      )}

      {/* The mark sits in a box of a stated size whatever fills it. A help
          icon carries its own aspect ratio and an app glyph does not, and
          without the box the two draw rows of different heights. */}
      {(mark !== undefined || icon !== undefined) && (
        // An icon is heavy at the top; half a pixel up centres it on the label.
        <span className="grid size-icon shrink-0 -translate-y-[0.5px] place-items-center" aria-hidden="true">
          {mark === undefined && icon !== undefined ? (
            icon ? (
              <DocIconClient
                src={icon}
                alt=""
                className="size-icon"
                // The list only mounts the rows on screen, so a lazy load only
                // adds a frame between a row and its icon.
                priority
                // The install ships a few pages whose icon file is not in it.
                // A blank where every neighbour has a mark reads as a fault;
                // the page glyph reads as a page.
                fallback={<Stand className="size-icon text-neutral-400" />}
              />
            ) : (
              <Stand className="size-icon text-neutral-400" />
            )
          ) : (
            mark
          )}
        </span>
      )}

      <span
        data-label=""
        className={cn(
          "min-w-0 flex-1 truncate text-row tracking-[-0.01em]",
          header && "font-medium",
          raised ? "text-neutral-950" : header ? "text-neutral-700 group-hover:text-neutral-950" : "text-neutral-600 group-hover:text-neutral-950",
        )}
      >
        {label}
      </span>

      {/* A page row has no arrow and no slot for one, so its chip pads its
          icon like any row. Its flag stands at the end, where a kept page
          says so without moving its name. */}
      {kept && <Icons.bookmark className="ml-2xs size-glyph shrink-0 fill-current text-neutral-600" strokeWidth={2} aria-hidden="true" />}

      {count !== undefined && (
        <span className="shrink-0 text-[11px] text-neutral-600 tabular-nums opacity-0 transition-opacity duration-(--duration-fast) group-hover:opacity-100 motion-reduce:transition-none">
          {count.toLocaleString()}
        </span>
      )}
    </>
  );

  return to ? (
    // The read starts when the pointer arrives, not when the button goes
    // down: the trip from one row to the next is longer than the read.
    <>
    <Link
      ref={anchorRef}
      to={to}
      {...pointer}
      onPointerEnter={(event) => {
        titleIfCut(event, label);
        warm(to.replace(/^\/+/, ""));
        pointer.onPointerEnter();
      }}
      // The row goes on the press like every other control, and the rule that
      // makes it so is one listener — see lib/ui/press. Nothing to wire here.
      onClick={() => onClick?.()}
      {...shared}
      className={cn("group", shared.className)}
    >
      {content}
    </Link>
    {tip}
    </>
  ) : (
    <button
      type="button"
      onClick={() => onClick?.()}
      onPointerEnter={(event) => {
        titleIfCut(event, label);
        onPointerEnter?.();
      }}
      {...shared}
      className={cn("group", shared.className)}
    >
      {content}
    </button>
  );
}
