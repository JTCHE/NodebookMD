import { useEffect, useState } from "react";
import { inTauri, invoke } from "@/lib/backend";
import { useWindowFlag } from "@/components/shell/WindowControls";

/** How far a corner button stands in from the window's edges. */
const INSET = 4;

/**
 * Puts the window's corner on the root as two values (globals.css):
 * `--window-corner`, the window's own radius, for a button flush in the
 * corner; `--window-corner-button`, that radius less the inset, for a button
 * 4px in, so its curve is concentric with the window's.
 *
 * The OS gives the radius (`window_corner`), so each Windows and macOS
 * version gets its own. A maximized or full-screen window has square corners.
 * A corner no larger than the inset has no concentric curve: there the button
 * keeps its usual corner, not a square one.
 */
export function useWindowCorner() {
  const [corner, setCorner] = useState(0);
  const maximized = useWindowFlag((shell) => shell.isMaximized());
  const fullscreen = useWindowFlag((shell) => shell.isFullscreen());

  useEffect(() => {
    if (!inTauri) return;
    void invoke<number>("window_corner").then(setCorner, () => {});
  }, []);

  const radius = maximized || fullscreen ? 0 : corner;
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--window-corner", `${radius}px`);
    root.setProperty("--window-corner-button", radius > INSET ? `${radius - INSET}px` : "var(--radius-md)");
  }, [radius]);
}
