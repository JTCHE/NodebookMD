import { useEffect, useState } from "react";
import { PlayIcon } from "./VideoPlayIcon";
import "./DocVideoClient.css";

/** Thumbnails already asked for, so a page read again asks Vimeo nothing. */
const thumbnails = new Map<string, Promise<string | null>>();

/** The clip's still, from Vimeo's oEmbed answer. Null where there is none. */
function thumbnail(clip: string): Promise<string | null> {
  let answer = thumbnails.get(clip);
  if (!answer) {
    const url = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${clip}`)}&width=1280`;
    answer = fetch(url)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { thumbnail_url?: string } | null) => data?.thumbnail_url ?? null)
      .catch(() => null);
    thumbnails.set(clip, answer);
  }
  return answer;
}

/** A Vimeo clip the help page embeds — `vimeo` in the parser's `markdown.rs`.
    The page shows the clip's still, which Vimeo's oEmbed names. The player
    itself loads only when the reader presses play. Offline, or where Vimeo
    has no still, the frame stays plain. `dnt=1` asks Vimeo not to track the
    viewer. */
export function Vimeo({ id, title }: { id: string; title?: string }) {
  const [playing, setPlaying] = useState(false);
  const [still, setStill] = useState<string | null>(null);
  const clip = id.replace(/\D/g, "");

  useEffect(() => {
    if (!clip) return;
    let live = true;
    void thumbnail(clip).then((url) => live && setStill(url));
    return () => {
      live = false;
    };
  }, [clip]);

  if (!clip) return null;
  const label = title ? `${title} — Vimeo` : "Play on Vimeo";
  return (
    // The frame and the play button are the video player's own (DocVideoClient).
    <div className="markdown-media markdown-video not-prose relative isolate my-4 bg-muted" style={{ aspectRatio: "16 / 9" }}>
      {playing ? (
        <iframe
          src={`https://player.vimeo.com/video/${clip}?autoplay=1&dnt=1`}
          title={title || "Vimeo video"}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={label}
          className="video-still absolute inset-0 cursor-interactive outline-none"
        >
          {/* `m-0!`: the article's margin for pictures, later in the sheet, pushed it down. */}
          {still && <img src={still} alt="" className="absolute inset-0 m-0! size-full object-cover" />}
          <span className="video-center">
            <PlayIcon className="translate-x-[7%]" />
          </span>
        </button>
      )}
    </div>
  );
}
