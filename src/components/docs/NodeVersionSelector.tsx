import { Check, ChevronDown } from "lucide-react";
import { useNavigate } from "react-router";
import { Hint } from "@/components/ui/Hint";
import { cn } from "@/lib/utils";
import { MENU_ICON, MENU_ITEM, useMenu } from "@/lib/ui/menu";
import { UnfoldingMenu } from "@/components/ui/UnfoldingMenu";
import type { NodeVersion } from "@/lib/pages";

/** `4.0` reads as "Version 4.0". "Latest" and "Earlier" read as they are. */
function named(label: string): string {
  return /^\d/.test(label) ? `Version ${label}` : label;
}

/**
 * Which version of the node this page describes, and the way to the others.
 *
 * The search and the title list hold only the newest version, so an older one
 * opens only from here or from a link that names it. A page that is not the
 * newest says so in the colour of the chip. See spec: Node Version Selector.
 */
export function NodeVersionSelector({ versions, path }: { versions: NodeVersion[]; path: string }) {
  const navigate = useNavigate();
  const { open, setOpen, container, menu, trigger, onKeyDown } = useMenu();
  const current = versions.find((version) => version.path === path);
  if (!current || versions.length < 2) return null;
  const latest = versions[0];
  const onLatest = current === latest;

  // Each item's key is the first character of its own label ("2" in 2.0,
  // "L" in Latest), underlined like the access letters of the other menus.
  // A character two labels share is no key.
  const firsts = versions.map((version) => version.label[0].toLowerCase());
  const keyed = (version: NodeVersion) => firsts.filter((first) => first === version.label[0].toLowerCase()).length === 1;
  const onMenuKey = (event: React.KeyboardEvent) => {
    const hit = open && !event.ctrlKey && !event.altKey && !event.metaKey && versions.find((version) => keyed(version) && version.label[0].toLowerCase() === event.key.toLowerCase());
    if (hit) {
      event.preventDefault();
      pick(hit);
      return;
    }
    onKeyDown(event);
  };

  function pick(version: NodeVersion) {
    setOpen(false);
    if (version !== current) navigate(`/${version.path}`);
  }

  return (
    <Hint side="below" off={open} label={onLatest ? "Latest version" : `Latest is ${latest.label}`}>
    <UnfoldingMenu
      open={open}
      containerRef={container}
      onKeyDown={onMenuKey}
      className="-ml-2 mr-xs print:hidden"
      head={
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
        className={cn(
          // A ghost picker like Copy; only an older version is marked. Open,
          // the menu's panel is its look.
          "inline-flex h-6 cursor-interactive items-center gap-1 rounded-md px-2 text-xs transition-colors duration-(--duration-fast) [corner-shape:squircle] focus-ring motion-reduce:transition-none",
          onLatest
            ? "text-neutral-600 pointer-hover:not-aria-expanded:bg-muted pointer-hover:text-foreground aria-expanded:text-foreground"
            : "not-aria-expanded:bg-brand/10 text-brand-700 dark:text-brand-bright pointer-hover:not-aria-expanded:bg-brand/15",
        )}
      >
        {named(current.label)}
        <ChevronDown
          className={cn("-mr-0.5 size-3 transition-transform duration-150 motion-reduce:transition-none", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      }
    >
        <div ref={menu} role="listbox" aria-label="Versions of this node" className="w-48 outline-none">
          {versions.map((version) => (
            <button
              key={version.path}
              type="button"
              role="option"
              aria-selected={version === current}
              onClick={() => pick(version)}
              className={cn(MENU_ITEM, version === current && "text-foreground")}
            >
              <Check className={cn(MENU_ICON, "text-current", version !== current && "invisible")} aria-hidden="true" />
              <span>
                {named(version.label).slice(0, -version.label.length)}
                {keyed(version) ? <u className="underline-offset-2">{version.label[0]}</u> : version.label[0]}
                {version.label.slice(1)}
              </span>
              {version === latest && version.label !== "Latest" && (
                <span className="ml-auto text-caption text-neutral-500">Latest</span>
              )}
            </button>
          ))}
        </div>
    </UnfoldingMenu>
    </Hint>
  );
}
