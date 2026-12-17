/**
 * Every glyph the app chrome draws, in one place.
 *
 * The shell never imports an icon package directly. It asks for a ROLE —
 * `Icons.bookmark`, `Icons.back` — so swapping the drawing behind a role is an
 * edit to this file and to nothing else. A role that lucide already draws well
 * is an alias; a role lucide has no honest match for (the Windows caption
 * buttons, which must be the OS shapes and not a rounded-cap approximation) is
 * drawn here.
 *
 * Sizes are NOT set here. A role is used at 10px in a tree row and at 15px in a
 * list row, so the caller states the size and this file states the shape.
 */
import { cn } from "@/lib/utils";
import {
  AppWindow,
  Plus,
  House,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Bug,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  ChevronUp,
  Clock,
  Code2,
  FileText,
  Folder,
  Library,
  ListFilter,
  Workflow,
  PanelLeft,
  Pin,
  Search,
  Settings,
  X,
  Moon,
  Monitor,
  Sun,
  type LucideIcon,
  Bot,
  ShieldCheck,
  TriangleAlert,
  ArrowUpRight,
  Type,
  Info,
  RotateCcw,
} from "lucide-react";

export type IconComponent = LucideIcon | ((props: { className?: string }) => React.ReactElement);

/**
 * The Windows 11 caption buttons.
 *
 * Drawn rather than aliased: the OS shapes have square caps on a 10px box, and
 * lucide's round caps read as a different application's buttons sitting in the
 * title bar. The line weight comes from the stylesheet, as for every icon, and
 * `crispEdges` puts the straight lines on whole device pixels. The box does not
 * clip: a line on its edge would be cut at a part of a device pixel, and blur.
 */
function CaptionMinimize({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} fill="none" stroke="currentColor" shapeRendering="crispEdges" overflow="visible" aria-hidden="true">
      <path d="M0 5h10" />
    </svg>
  );
}

function CaptionMaximize({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} fill="none" stroke="currentColor" shapeRendering="crispEdges" overflow="visible" aria-hidden="true">
      <rect x="0.5" y="0.5" width="9" height="9" />
    </svg>
  );
}

/** Two offset squares, the shape Windows uses once a window is maximized. */
function CaptionRestore({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} fill="none" stroke="currentColor" shapeRendering="crispEdges" overflow="visible" aria-hidden="true">
      <path d="M2.5 2.5V0.5h7v7h-2" />
      <rect x="0.5" y="2.5" width="7" height="7" />
    </svg>
  );
}

function CaptionClose({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M0 0l10 10M10 0L0 10" />
    </svg>
  );
}

/** The keep-on-top pin. The font's pin leans left; it is mirrored so its
    needle points down-right, as the search handle beside it does. The head is one closed box, so a `fill-current`
    class fills it for the pinned state. It sits on the maximize square's
    grid: strokes on half units, 10 units from edge to edge. */
function CaptionPin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} fill="none" stroke="currentColor" shapeRendering="crispEdges" overflow="visible" aria-hidden="true">
      <rect x="2.5" y="0.5" width="5" height="4" />
      <path d="M0.5 5.5h9M5 5.5v4" />
    </svg>
  );
}

/** The pin with its head filled, for the pinned state. */
function CaptionPinned({ className }: { className?: string }) {
  return <CaptionPin className={cn(className, "fill-current")} />;
}

/** The bar pin with its head filled, for the pinned state. */
function KeptOnTop({ className }: { className?: string }) {
  return <Pin className={cn(className, "fill-current")} />;
}

/** The search, on the same grid: a closed octagon for the lens, as a circle
    cannot be sharp at 10px, and a 45° handle. */
function CaptionSearch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} fill="none" stroke="currentColor" overflow="visible" aria-hidden="true">
      <path d="M2.5 0.5h3l2 2v3l-2 2h-3l-2-2v-3zM6.5 6.5l3 3" />
    </svg>
  );
}

/** On Windows the caption glyphs come from the system's own icon font, the
    one Windows draws its caption buttons with. Its glyphs are hinted for each
    display scale, so they stay sharp where a drawn line falls between
    device pixels. Windows 10 has the same glyphs in Segoe MDL2 Assets.
    Elsewhere the drawn glyph stands in. */
const SYSTEM_GLYPHS = navigator.userAgent.includes("Windows");

/** Caption glyphs are made for 10px. A general glyph, as the search and the
    pin, is drawn thinner, for a larger size: at 12px its stroke is one full
    device pixel and its optical size matches the maximize square. */
function systemGlyph(codepoint: string, Drawn: (props: { className?: string }) => React.ReactElement, size = 10, lift = size === 10 ? 0 : 0.03, mirror = false) {
  if (!SYSTEM_GLYPHS) return Drawn;
  return function SystemGlyph({ className }: { className?: string }) {
    return (
      <span
        aria-hidden="true"
        className={cn(className, "grid place-items-center leading-none")}
        // A larger glyph's ink sits low in its em box; the lift puts it on
        // the window controls' centre line. Its own layer makes Chromium
        // draw it in grey antialiasing, as Windows draws its caption glyphs,
        // with no ClearType colour fringe.
        style={{
          fontFamily: "'Segoe Fluent Icons', 'Segoe MDL2 Assets'",
          fontSize: size,
          transform: `translate3d(0, ${-lift}em, 0)${mirror ? " scaleX(-1)" : ""}`,
          // A general glyph is drawn for 16px, so at this size its stroke is
          // under one pixel. The outline brings it to the caption glyphs' weight.
          WebkitTextStroke: size === 10 ? undefined : "0.3px currentColor",
        }}
      >
        {/* Each code point is a layer in the same cell, as the pinned pin is
            the fill on top of the outline. */}
        {Array.from(codepoint, (layer) => (
          <span key={layer} style={{ gridArea: "1 / 1" }}>
            {layer}
          </span>
        ))}
      </span>
    );
  };
}

/** The Obsidian mark, so the app's way out to Obsidian reads as Obsidian. */
function ObsidianIcon({ className }: { className?: string }) {
  // Drawn as a stroke, like the lucide icons beside it: the gem's outline and
  // the curved crease that splits it.
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 2l7.5 1.5 4.5 9-4 9.5-9-2.5-3.5-6.5 2-7z" />
      <path d="M8 2c-.5 4 .5 7.5 3 10s4 6 5 10" />
    </svg>
  );
}

export const Icons = {
  /* App chrome */
  sidebarToggle: PanelLeft,
  back: ArrowLeft,
  forward: ArrowRight,
  settings: Settings,
  themeLight: Sun,
  themeDark: Moon,
  themeSystem: Monitor,
  bugReport: Bug,
  search: Search,
  home: House,
  newWindow: AppWindow,
  newTab: Plus,

  /* Window caption */
  captionMinimize: systemGlyph("\uE921", CaptionMinimize),
  captionMaximize: systemGlyph("\uE922", CaptionMaximize),
  captionRestore: systemGlyph("\uE923", CaptionRestore),
  captionClose: systemGlyph("\uE8BB", CaptionClose),

  /* Disclosure */
  expanded: ChevronDown,
  collapsed: ChevronRight,
  stepBack: ChevronLeft,
  stepForward: ChevronRight,
  /** The find bar: the match above, the match below. */
  findPrevious: ChevronUp,
  findNext: ChevronDown,
  /** The find bar on a class page: show only the methods that match. */
  filterMethods: ListFilter,
  /** Open or close every method on a class page. */
  expandAll: ChevronsUpDown,
  collapseAll: ChevronsDownUp,

  /* Window */
  pin: systemGlyph("\uE718", CaptionPin, 10.5, undefined, true),
  pinned: systemGlyph("\uE718\uE842", CaptionPinned, 10.5, undefined, true),
  captionSearch: systemGlyph("\uE721", CaptionSearch, 11.5, 0.02),
  /** Keep on top as a bar button, where no caption buttons stand beside it. */
  keepOnTop: Pin,
  keptOnTop: KeptOnTop,
  versionPicker: ChevronsUpDown,

  /* Content */
  bookmark: Bookmark,
  obsidian: ObsidianIcon,
  chosen: Check,
  dismiss: X,
  recent: Clock,
  agents: Bot,
  privacy: ShieldCheck,
  warning: TriangleAlert,
  external: ArrowUpRight,
  reading: Type,
  about: Info,
  /** Puts one setting back to its default. */
  reset: RotateCcw,
  /** A page the help holds no icon for. */
  page: FileText,
  /** A section the help holds no icon for. A section holds pages, so the page
      glyph is the wrong shape: it says the row IS a page. */
  section: Folder,

  /* The four groups the sidebar tree opens with. Keyed by the group id in
     `lib/landing/tree.ts`, so a new group there asks for a mark here. */
  groupNodes: Workflow,
  groupLanguages: Code2,
  groupLearn: BookOpen,
  groupReference: Library,
} satisfies Record<string, IconComponent>;

export type IconRole = keyof typeof Icons;

/** The mark for a top-level tree group, by its id. */
export function groupIcon(id: string): IconComponent | null {
  const role = `group${id.charAt(0).toUpperCase()}${id.slice(1)}` as IconRole;
  return role in Icons ? Icons[role] : null;
}
