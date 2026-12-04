import { useEffect, useRef, useState } from "react";
import reiSprite from "@/assets/ask/rei-ask-sprite.webp.asset.json";

const TITLE = "> AskRei";

// start fetching the drawing engine as soon as this file loads, not after first paint
const loadEngine = () => import("./reiSeasonsEngine");
const enginePromise = typeof window !== "undefined" ? loadEngine() : null;
enginePromise?.catch(() => {});

/**
 * Banner for the /ask page: Rei's four-seasons scene rendered as ASCII glyphs,
 * cropped so Rei sits in the centre. The drawing engine loads on demand so the
 * rest of the page never waits for it.
 */
const AskReiAsciiHero = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [typed, setTyped] = useState(0);

  // terminal-style title: types in once, then the block cursor keeps blinking
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(TITLE.length);
      return;
    }
    let i = 0;
    let timer: number;
    const step = () => {
      i += 1;
      setTyped(i);
      if (i < TITLE.length) timer = window.setTimeout(step, 110);
    };
    timer = window.setTimeout(step, 450);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    (enginePromise ?? loadEngine())
      .then(({ createReiSeasons }) => {
        if (cancelled) return;
        dispose = createReiSeasons(canvas, reiSprite.url, {
          animate,
          onReady: () => !cancelled && setReady(true),
        });
      })
      .catch(() => {
        /* no WebGL: the dark card stays as the backdrop */
      });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div
      data-testid="ask-ascii-hero"
      className="relative w-full overflow-hidden rounded-2xl aspect-[2/1] sm:aspect-[697/243]"
      style={{ background: "#141414", border: "0.5px solid hsla(18, 52%, 82%, 0.22)" }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 block h-full w-full transition-opacity duration-300"
        style={{ opacity: ready ? 1 : 0 }}
      />
      <h1
        className="absolute left-4 top-3 sm:left-5 sm:top-4 m-0 text-sm font-semibold"
        style={{
          fontFamily: "'SF Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace",
          color: "hsl(18, 52%, 82%)",
          letterSpacing: "0.04em",
          textShadow: "0 1px 6px rgba(0,0,0,0.75)",
        }}
      >
        <span className="sr-only">{TITLE}</span>
        <span aria-hidden="true" className="inline-flex items-center">
          <span className="whitespace-pre">{TITLE.slice(0, typed)}</span>
          <span
            data-testid="ask-title-cursor"
            className="ask-title-cursor ml-0.5 inline-block"
            style={{ width: "0.6em", height: "1.1em", background: "hsl(18, 52%, 82%)" }}
          />
        </span>
      </h1>
    </div>
  );
};

export default AskReiAsciiHero;
