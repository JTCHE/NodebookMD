import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { LucideArrowUpRight } from "lucide-react";
import { useLocation, useNavigate, useNavigationType } from "react-router";
import type { Components } from "react-markdown";
import { cn } from "@/lib/utils";
import { Breadcrumbs } from "@/components/docs/Breadcrumbs";
import SearchOverlay, { type SearchOverlayRef } from "@/components/docs/SearchOverlay";
import { PageHeader } from "@/components/docs/PageHeader";
import { Inheritance } from "@/components/docs/Inheritance";
import { usePageOrigin } from "@/lib/page-origin";
import { TableOfContents } from "@/components/docs/TableOfContents";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { markdownComponents } from "@/components/docs/markdown";
import { Body } from "@/components/docs/markdown/Body";
import NotFoundPage from "@/components/docs/NotFoundPage";
import { extractHeadings } from "@/lib/markdown/headings";
import { detectLanguage } from "@/lib/markdown/utils";
import { showToast } from "@/components/ui/toast-notification";
import { recordVisit } from "@/lib/store/library";
import { sideFxUrl } from "@/lib/sidefx";
import { pageKind } from "@/lib/ranking";
import { forgetPages, known, read, type PageError, type PageView } from "@/lib/pages";
import { onBuildChanged } from "@/lib/install";
import { isTyping, useHotkey } from "@/lib/hotkeys";
import { flashText } from "@/lib/ui/flash-text";
import { reducedMotion } from "@/lib/ui/motion";
import { findAnchor, jumpTo } from "@/components/docs/toc/measure";

/**
 * Where the reader left each page, by history entry. The map lives outside
 * the component because the reading view is remounted on every move, and
 * `location.key` names the entry the offset belongs to — the same path
 * visited twice is two entries, each with its own place.
 */
const offsets = new Map<string, number>();

// Save before React changes the body: a shorter page would clamp scrollTop.
class ScrollSnapshot extends Component<{
  entryKey: string;
  path: string;
  pagePath?: string;
  scroller: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}> {
  save(props = this.props) {
    if (props.pagePath === props.path && props.scroller.current) {
      offsets.set(props.entryKey, props.scroller.current.scrollTop);
    }
  }

  getSnapshotBeforeUpdate(previous: Readonly<typeof this.props>) {
    if (previous.entryKey !== this.props.entryKey || previous.path !== this.props.path) this.save(previous);
    return null;
  }

  componentDidUpdate() {}

  componentWillUnmount() {
    this.save();
  }

  render() {
    return this.props.children;
  }
}

/**
 * What to call a page whose help file gives no title.
 *
 * A handful of pages in every build carry no `= Title =` line. The reading
 * view still has to name the page — in the heading, in the breadcrumb, and in
 * the trail — so it takes the first heading in the body, and failing that the
 * last part of the path, which is what the reader typed to get here.
 */
/** How long a page stays on screen before it enters Recents. */
const RECENT_AFTER_MS = 2000;

function nameOf(view: PageView, path: string): string {
  if (view.name.trim()) return view.name;
  const heading = /^#{1,3}\s+(.+)$/m.exec(view.markdown)?.[1]?.trim();
  if (heading) return heading;
  const last = path.split("/").pop() ?? path;
  return last.charAt(0).toUpperCase() + last.slice(1);
}

/** Pixels a second for a held arrow key: near the pace of the browser's own. */
const GLIDE_SPEED = 1100;

/** Scrolls the box at a steady speed, one step per frame. Returns the stop. */
function startGlide(box: HTMLElement, direction: 1 | -1): () => void {
  let last = performance.now();
  // Kept apart from scrollTop, which rounds a short step away on some screens.
  let top = box.scrollTop;
  let frame = requestAnimationFrame(function step(now) {
    top += direction * GLIDE_SPEED * ((now - last) / 1000);
    box.scrollTop = top;
    last = now;
    frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}

/** The reading view. Rust reads and parses the page; this draws it with the
    same component map the site uses. */
export default function Page() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const path = location.pathname.replace(/^\/+/, "");
  const fromPath = usePageOrigin(path);
  // A page already read draws on the first render, not one render later.
  const [page, setPage] = useState<PageView | null>(() => known(path) ?? null);
  const [error, setError] = useState<PageError | null>(null);
  const [shownPath, setShownPath] = useState(path);
  if (shownPath !== path) {
    setShownPath(path);
    const held = known(path);
    if (held) {
      setPage(held);
      setError(null);
    }
  }

  // The page on screen is NOT cleared while the next one is read. Clearing it
  // put a blank frame in the middle of every navigation — measured at 27ms,
  // and up to 75ms — which reads as a flash rather than as a page opening.
  // The old text standing for one more frame is the lesser of the two.
  useEffect(() => {
    // `nodes/sop` names a folder, and the page read is `nodes/sop/index`.
    // The address takes that name, so the tab, the sidebar, the recent pages
    // and the crumbs all find the page.
    const settle = (view: PageView) => {
      if (view.path === path) return false;
      navigate(`/${view.path}${location.search}${location.hash}`, { replace: true });
      return true;
    };
    const held = known(path);
    if (held) {
      if (settle(held)) return;
      setPage(held);
      setError(null);
      return;
    }
    let live = true;
    read(path)
      .then((view) => {
        if (!live) return;
        if (settle(view)) return;
        setPage(view);
        setError(null);
      })
      .catch((reason: PageError) => {
        if (!live) return;
        setPage(null);
        setError(reason);
      });
    return () => {
      live = false;
    };
  }, [path]);

  // Switching the Houdini build makes every page held in memory wrong, so the
  // open one is read again out of the new build.
  //
  // A page that the new build does not have leaves the reader where they are.
  // The alternative is a 404 in place of a page they were reading, which loses
  // their place to say something a line of text says better. The breadcrumb
  // still names the build the text came from, so the window does not lie.
  useEffect(() => {
    return onBuildChanged(() => {
      forgetPages();
      read(path)
        .then((view) => {
          setPage(view);
          setError(null);
        })
        .catch((reason: PageError) => {
          if (reason.missing) {
            showToast("This page does not exist in the selected Houdini build");
            return;
          }
          setPage(null);
          setError(reason);
        });
    });
  }, [path]);

  // Where the reader is in the page, kept against the entry they are on, so
  // the back arrow can put them there again.
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box || page?.path !== path) return;
    const key = location.key;
    const save = () => offsets.set(key, box.scrollTop);
    box.addEventListener("scroll", save, { passive: true });
    return () => box.removeEventListener("scroll", save);
  }, [location.key, page?.path, path]);

  // A page kept on screen keeps its scroll offset with it, so a new page that
  // names no section has to be put back at the top by hand. The window itself
  // never scrolls under the shell — this column does.
  //
  // Back, forward and a switch of tab are the exception: the reader is
  // returning to a page they already read, and the top of it is not where
  // they left — nor the section the address names. The body draws whole on
  // return, so the saved place exists before the page is painted.
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box || page?.path !== path) return;
    const want = navigationType === "POP" ? offsets.get(location.key) : undefined;
    if (want === undefined && location.hash) return;
    if (!want) {
      box.scrollTo(0, 0);
      return;
    }
    const aimAtIt = () => box.scrollTo({ top: want, behavior: "instant" });
    aimAtIt();
    const watch = new ResizeObserver(aimAtIt);
    const article = box.querySelector("article");
    if (article) watch.observe(article);
    const stop = () => {
      watch.disconnect();
      box.removeEventListener("wheel", stop);
      box.removeEventListener("touchstart", stop);
      clearTimeout(timer);
    };
    box.addEventListener("wheel", stop, { passive: true });
    box.addEventListener("touchstart", stop, { passive: true });
    const timer = setTimeout(stop, 3000);
    return stop;
  }, [page, path, location.hash, location.key, navigationType]);

  // What fills the Recents list. It is written when the page is on screen, so
  // a path that fails to read never enters the list, and only after the page
  // stays a moment, so pages passed through on the way to another do not.
  useEffect(() => {
    if (page?.path !== path) return;
    const timer = setTimeout(() => recordVisit({ path, title: nameOf(page, path), icon: page.icon }), RECENT_AFTER_MS);
    return () => clearTimeout(timer);
  }, [page, path]);

  // A search hit names a section, and F1 names a parameter, so the reader
  // arrives at `#parameters` or `#class` and has to land on it. The anchor is
  // waited for rather than read at once: the heading does not exist until the
  // markdown above has rendered.
  //
  // One frame is not enough. On a cold page the pictures and the icons above
  // the anchor have no height yet, so the anchor sits near the end of a short
  // page, the scroll is clipped to that end, and the reader lands on the last
  // line of the page instead. The aim is held until the box stops growing, or
  // until the reader takes over.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    // Only on the page the address names: the old page stays on screen while
    // the next one is read, and it does not have the next page's sections.
    if (!id || page?.path !== path) return;
    // A search excerpt aims at its own words, below, and holds that aim.
    if ((location.state as { find?: string } | null)?.find) return;
    // A return to the entry puts the reader where they left it, above.
    if (navigationType === "POP" && offsets.has(location.key)) return;
    const box = scroller.current;
    if (!box) return;
    const aimAtIt = () => {
      const target = findAnchor(id);
      if (target) jumpTo(target);
      return Boolean(target);
    };

    const watch = new ResizeObserver(() => aimAtIt());
    const stop = () => {
      watch.disconnect();
      box.removeEventListener("wheel", stop);
      box.removeEventListener("touchstart", stop);
      clearTimeout(timer);
    };
    // The reader wins: a wheel or a finger ends the aim where they put it.
    box.addEventListener("wheel", stop, { passive: true });
    box.addEventListener("touchstart", stop, { passive: true });
    const timer = setTimeout(stop, 3000);

    const frame = requestAnimationFrame(() => {
      // A doc page can name a section that this page does not have, and F1 on
      // a spare parameter names one no page has. Saying so beats a click that
      // looks like it did nothing.
      if (!aimAtIt()) {
        showToast(`This page has no section named "${id}"`);
        stop();
        return;
      }
      // The article, not the box: the box keeps its own size while the page
      // inside it grows.
      const article = box.querySelector("article");
      if (article) watch.observe(article);
    });
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [location.hash, location.key, location.state, navigationType, page, path]);

  // A search excerpt the reader picked: the page opens at those words and
  // marks them. Once per navigation, so the same excerpt picked twice marks
  // twice. Runs after the section scroll above and wins over it.
  const flashed = useRef<string | null>(null);
  useEffect(() => {
    const find = (location.state as { find?: string } | null)?.find;
    if (!find || page?.path !== path || flashed.current === location.key) return;
    if (navigationType === "POP" && offsets.has(location.key)) return;
    flashed.current = location.key;
    const frame = requestAnimationFrame(() => {
      const shell = scroller.current;
      const article = shell?.querySelector("article");
      const main = article?.parentElement;
      if (!shell || !article || !main) return;
      const section = location.hash ? findAnchor(decodeURIComponent(location.hash.slice(1))) : null;
      // Words the page no longer has: the section the hit named, at least.
      if (!flashText(article, main, shell, find, section) && section) jumpTo(section);
    });
    return () => cancelAnimationFrame(frame);
  }, [location.key, location.state, location.hash, navigationType, page, path]);

  // The overlay owns ⌘K itself.
  const search = useRef<SearchOverlayRef>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // The arrow and page keys scroll the page, wherever the focus is. The
  // browser scrolls the box that holds the focus, and after a click in the
  // side panel that box is the panel. Inside the page the browser does it.
  useHotkey((event) => {
    const shell = scroller.current;
    const target = event.target as HTMLElement;
    if (!shell || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTyping(target) || shell.contains(target) || target.closest("[role=menu], [role=listbox], [role=dialog]")) return;
    const page = shell.clientHeight * 0.9;
    const by: Record<string, number> = {
      ArrowDown: 40,
      ArrowUp: -40,
      PageDown: page,
      PageUp: -page,
      End: shell.scrollHeight,
      Home: -shell.scrollHeight,
    };
    // A space on a focused button pushes the button.
    if (event.key === " " && target === document.body) by[" "] = event.shiftKey ? -page : page;
    if (!(event.key in by)) return;
    event.preventDefault();
    // A held arrow glides at a steady speed until the key comes up. A smooth
    // scroll per repeat restarts its ease on every press: the page crawls
    // while the key is down, then runs on to the sum of all the presses.
    if (event.repeat && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      if (!glide.current) glide.current = startGlide(shell, event.key === "ArrowDown" ? 1 : -1);
      aim.current = null;
      return;
    }
    // A press during a smooth scroll adds to where that scroll goes, not to
    // where it is now. Otherwise quick presses move the page one step.
    const max = shell.scrollHeight - shell.clientHeight;
    const from = aim.current ?? shell.scrollTop;
    aim.current = Math.min(max, Math.max(0, from + by[event.key]));
    shell.scrollTo({ top: aim.current, behavior: "smooth" });
  });
  const aim = useRef<number | null>(null);
  const glide = useRef<(() => void) | null>(null);
  useEffect(() => {
    const end = () => {
      glide.current?.();
      glide.current = null;
    };
    window.addEventListener("keyup", end);
    window.addEventListener("blur", end);
    return () => {
      end();
      window.removeEventListener("keyup", end);
      window.removeEventListener("blur", end);
    };
  }, []);

  useEffect(() => {
    const shell = scroller.current;
    if (!shell) return;
    const done = () => (aim.current = null);
    shell.addEventListener("scrollend", done);
    return () => shell.removeEventListener("scrollend", done);
  }, []);

  // Read once and shared: the gutter reserved for the sticky list (below) and
  // the list itself (TableOfContents) have to agree on whether there is one —
  // a gutter held open for a list that never draws is a page pushed left off
  // centre for no list at all. One heading draws one row: a class that
  // documents its own methods holds one heading where a class that inherits
  // them holds two, and the family's pages must keep one column.
  // The layer over the scroller: the bar, and the column the list of contents
  // hangs off, put where the page's column is. The page keeps room for the
  // bar as tall as the bar is drawn, since its breadcrumbs wrap on a narrow
  // page.
  const bar = useRef<HTMLDivElement>(null);
  const [barHeight, setBarHeight] = useState<number>();
  const [gutter, setGutter] = useState<HTMLDivElement | null>(null);
  const column = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<{ left: number; width: number; zoom: number }>();
  useLayoutEffect(() => {
    const element = bar.current;
    const box = scroller.current;
    const pageColumn = column.current;
    if (!element || !box || !pageColumn) return;
    const observer = new ResizeObserver(() => {
      setBarHeight(element.offsetHeight);
      const rect = pageColumn.getBoundingClientRect();
      setFrame({ left: rect.left - box.getBoundingClientRect().left, width: rect.width, zoom: Number(getComputedStyle(pageColumn).zoom) || 1 });
    });
    for (const watched of [element, box, pageColumn]) observer.observe(watched);
    return () => observer.disconnect();
  }, []);
  // A wheel over the layer goes to the page, unless it lands on a list that
  // can still scroll that way. A native listener: the list of contents is a
  // portal, so a React handler here would not hear its wheel.
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = layer.current;
    if (!element) return;
    function forward(event: WheelEvent) {
      const box = scroller.current;
      if (!box) return;
      for (let node = event.target as HTMLElement | null; node && node !== element; node = node.parentElement) {
        if (node.scrollHeight <= node.clientHeight || !/auto|scroll/.test(getComputedStyle(node).overflowY)) continue;
        const room = event.deltaY < 0 ? node.scrollTop > 0 : node.scrollTop + node.clientHeight < node.scrollHeight - 1;
        if (room) return;
      }
      box.scrollBy({ top: event.deltaY * (event.deltaMode === 1 ? 16 : 1), behavior: "instant" });
    }
    element.addEventListener("wheel", forward, { passive: true });
    return () => element.removeEventListener("wheel", forward);
  }, []);

  const headings = useMemo(() => (page?.tree ? extractHeadings(page.tree) : []), [page]);
  const hasToc = headings.length > 0;
  const name = useMemo(() => (page ? nameOf(page, path) : ""), [page, path]);

  // A new page settles in with a short fade, so a click lands as a change of
  // page, not a cut. Once per path, not on each re-render of the tree.
  // Opacity only: a translate makes the article the containing block of the
  // absolute ToC, which then draws off its place until the animation ends.
  const article = useRef<HTMLElement>(null);
  const shown = Boolean(page);
  useLayoutEffect(() => {
    if (!shown || reducedMotion()) return;
    article.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" });
  }, [path, shown]);

  // The tree comes parsed from `read` (a worker). The components are made once
  // per page, so the body's slices keep their elements across renders.
  const pagePath = page?.path;
  const components = useMemo<Components>(
    () => ({
      ...markdownComponents,
      pre: ({ children }) => <CodeBlock language={detectLanguage(pagePath ?? "")}>{children}</CodeBlock>,
    }),
    [pagePath],
  );
  // A reader who arrives at a place in the page needs that place drawn. Only
  // for the page the address names: the old page stays on screen while the
  // next one is read, and it must not draw its whole length for an address
  // that is not its own.
  const whole = page?.path === path && Boolean(
    location.hash || (location.state as { find?: string } | null)?.find ||
    (navigationType === "POP" && offsets.get(location.key)),
  );
  const body = page?.tree && <Body key={page.path} tree={page.tree} components={components} whole={whole} />;

  return (
    <ScrollSnapshot entryKey={location.key} path={path} pagePath={page?.path} scroller={scroller}>
    {/* --page-bar-height is the height of the bar that stays at the top: the
        list of contents, the pill and a heading's jump offset clear it. */}
    <div className="relative flex min-h-0 flex-1 flex-col [--page-bar-height:2.75rem] print:block">
    <div
      ref={scroller}
      // The bar's width is held on a short page too, so the column does not
      // step sideways between a page that scrolls and one that does not.
      className="docs-shell @container flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable] print:block print:overflow-visible"
    >
      <SearchOverlay ref={search} />
      {/* The column is centred in the page pane, and the contents list hangs
          in the right gutter. The two gutters share the free width equally,
          but the right one never drops under the list's 200px plus the
          page's own side margin, so the list never touches the window edge.
          Both zoom with the column by the text size. Where the pane is too
          narrow for that, the left gutter gives up the rest. The list is
          not paid for by the text's own width. */}
      <div className={cn("flex min-h-0 flex-1 flex-col", hasToc && "@min-toc:grid @min-toc:grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(calc((200px_+_var(--page-x))*var(--text-zoom,1)),1fr)]")}>
        <div ref={column} className="relative col-start-2 mx-auto flex w-full max-w-page flex-1 flex-col">
        {/* Room for the bar, which is drawn in the layer above the scroller. */}
        <div aria-hidden="true" className="shrink-0 print:hidden" style={{ height: barHeight }} />
        <div className="flex-1 flex min-w-0 flex-col">
          {error?.missing ? (
            <NotFoundPage path={path} />
          ) : (
            // A narrow page's breadcrumbs wrap, and fill the bar down to its
            // foot: the title then comes close under them.
            // tabIndex: the skip link puts the focus here.
            <main tabIndex={-1} className="w-full min-w-0 outline-none px-page-x pt-7 pb-10 @max-xl:pt-2 print:p-0">
              {error && <p className="text-sm text-muted-foreground">{error.message}</p>}
              {page && (
                <article ref={article} className="prose prose-neutral dark:prose-invert max-w-none">
                  <PageHeader
                    entry={{ path, title: name, icon: page.icon }}
                    name={name}
                    nodeType={pageKind(path, page.nodeType)}
                    icon={page.icon}
                    since={page.since}
                    summary={page.summary}
                    markdown={page.portable}
                    versions={page.nodeVersions}
                    tree={page.tree}
                  />
                  <Inheritance items={page.inheritance} fromPath={fromPath} />
                  {/* NOT keyed on the page. React 19 leaves a keyed child's
                      nodes in the document when the child that replaces it
                      draws nothing, so the last page's list stayed on a page
                      that has none. TableOfContents puts its own state back
                      when the list changes. */}
                  <TableOfContents headings={headings} gutter={gutter} />
                  {body}
                </article>
              )}
            </main>
          )}
        </div>
        </div>
      </div>
    </div>
    {/* The bar and the list of contents sit in a layer over the scroller, not
        in it: when a scroll on macOS bounces at the top or the foot of the
        page, the scroller moves all of its content, sticky elements too.
        The layer reserves the same scrollbar gutter, so its container
        queries see the scroller's width, and its column is put where the
        page's column is. */}
    <div
      ref={layer}
      className="@container pointer-events-none absolute inset-0 z-20 overflow-hidden [scrollbar-gutter:stable] print:hidden"
    >
      {/* The column, put where the page's column is: the bar, and the list
          of contents that hangs off its right edge, from the top of the
          bar, so "On this page" sits on the same line as the breadcrumbs. */}
      {/* The page's column is zoomed by the text size (globals.css, .max-w-page):
          this one is zoomed the same, so its bar and list match. */}
      <div className="absolute inset-y-0" style={{ left: frame?.left, width: frame?.width }}>
      <div
        ref={setGutter}
        className="relative flex flex-col [zoom:var(--text-zoom,1)]"
        style={{ width: frame && frame.width / frame.zoom, height: "calc(100% / var(--text-zoom, 1))" }}
      >
        {/* The same page on sidefx.com, for a reader who wants the original. It
          sits on the breadcrumb line because that line is already the answer
          to "where am I", and the source is the last part of that answer.
          The bar stays at the top while the page scrolls under it. */}
        <div ref={bar} className="page-bar-scrim @container pointer-events-auto relative flex min-h-(--page-bar-height) shrink-0 items-center justify-between gap-md px-page-x">
          {page && (
            <Breadcrumbs
              path={page.path}
              version={page.version}
              title={name}
            />
          )}
          <a
            href={sideFxUrl(path)}
            target="_blank"
            rel="noopener noreferrer"
            className="group focus-ring ml-auto flex shrink-0 items-center rounded-sm text-meta text-muted-foreground transition-colors hover:text-foreground print:hidden"
          >
            SideFX
            <LucideArrowUpRight
              className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </a>
        </div>
      </div>
      </div>
    </div>
    </div>
    </ScrollSnapshot>
  );
}
