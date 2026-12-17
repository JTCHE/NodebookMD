/**
 * The bottom of the panel: the trail the reader has left, then the two
 * controls that belong to the app rather than to the documentation.
 *
 * It is pinned to the bottom rather than following the tree, so settings and
 * the theme switch are in the same place whether the tree is open or shut.
 */
import { REPO } from "@/lib/brand";
import { SETTINGS_KEYS, openSettings } from "@/components/settings/SettingsDialog";
import { cn } from "@/lib/utils";
import { Icons } from "@/lib/ui/icons";
import { Hint } from "@/components/ui/Hint";
import { BAR_BUTTON } from "@/lib/ui/button";
import { SidebarRow } from "./SidebarRow";
import { version } from "../../../../src-tauri/tauri.conf.json";

/* Bugs go to GitHub issues, in the reader's own browser. See spec: Bug Filing Button. */
const ISSUES = `${REPO}/issues/new`;

interface SidebarFooterProps {
  recentCount: number;
  recentsOpen: boolean;
  onToggleRecents: () => void;
  className?: string;
}

export function SidebarFooter({ recentCount, recentsOpen, onToggleRecents, className }: SidebarFooterProps) {

  return (
    <div className={cn("flex flex-col", className)}>
      {/* Not a header row: the clock and the word sit on the same axis and at
          the same weight as the pages above them, because Recents is a place
          to go and not a label over a list. */}
      <SidebarRow
        label="Recents"
        mark={<Icons.recent className={cn("size-icon", recentsOpen ? "text-neutral-800" : "text-neutral-500")} />}
        disclosure={recentsOpen ? "expanded" : "collapsed"}
        opensUp
        active={recentsOpen}
        count={recentCount}
        onClick={onToggleRecents}
      />

      {/* Settings and the bug report on the left; the build it is, as text, on
          the right. The theme lives in Settings. */}
      {/* A short rule, inset like the rows, between the trail and the app's own controls. */}
      <div className="mx-sm mt-xs h-px bg-hairline/60" />
      {/* The sidebar toggle's buttons, placed as it is: 4px from the panel's
          corner (the panel pads 8px), with that corner less 4px, so the two
          are concentric. */}
      <div className="mt-xs -mb-1 -ml-1 flex items-center gap-2xs pt-xs">
        <Hint label="Settings" keys={SETTINGS_KEYS}>
          <button
            type="button"
            aria-label="Settings"
            className={cn(BAR_BUTTON, "rounded-bl-(--sidebar-corner-button)")}
            onClick={openSettings}
          >
            <Icons.settings className="size-4" />
          </button>
        </Hint>
        <Hint label="File a bug on GitHub">
          <a href={ISSUES} target="_blank" rel="noopener noreferrer" aria-label="File a bug" className={BAR_BUTTON}>
            <Icons.bugReport className="size-4" />
          </a>
        </Hint>
        <span className="flex-1" />
        {/* Which build of the app this is: read, not pressed, so it ends the
            row as text. */}
        <span className="mr-xs text-[12px] text-neutral-500 tabular-nums">{version}</span>
      </div>
    </div>
  );
}
