import { useEffect, useState } from "react";
import { inTauri, invoke } from "@/lib/backend";
import { useWindowFlag } from "@/components/shell/WindowControls";

/** How far a corner button stands in from the window's edges. */
const INSET = 4;

/**
 * Puts `--window-corner-button` on the root (globals.css): the window's corner
 * radius less the inset, for a button 4px in from the corner, so its curve is
 * concentric with the window's. A button flush in the corner needs nothing:
 * the OS clips it to the window's own curve.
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
    document.documentElement.style.setProperty("--window-corner-button", radius > INSET ? `${radius - INSET}px` : "var(--radius-md)");
  }, [radius]);
}
