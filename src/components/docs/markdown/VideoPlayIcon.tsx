import type { SVGProps } from "react";

/** Play and pause are filled: the main button's two states read at a glance.
    Their round corners are in the path, not drawn by a stroke: a stroke over
    a fill in a see-through colour paints the edge twice, as a bright rim. */
export function solid(path: string) {
  return function PlayerIcon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg {...props} viewBox="0 0 24 24" aria-hidden="true">
        <path d={path} fill="currentColor" />
      </svg>
    );
  };
}

/** The play mark of every clip on a page: the video player and the Vimeo still. */
export const PlayIcon = solid("M4.5 5.2Q4.5 3.6 5.9 4.37L18.4 11.23Q19.8 12 18.4 12.77L5.9 19.63Q4.5 20.4 4.5 18.8Z");
