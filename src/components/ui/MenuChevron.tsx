import { cn } from "@/lib/utils";
import { Icons } from "@/lib/ui/icons";

/** The chevron of a drop-down's button: it points the way the menu goes,
    down while closed, up while open. One turn for every drop-down. */
export function MenuChevron({ open, className }: { open: boolean; className?: string }) {
  return (
    <Icons.expanded
      aria-hidden="true"
      className={cn("shrink-0 transition-transform duration-150 motion-reduce:transition-none", open && "rotate-180", className)}
    />
  );
}
