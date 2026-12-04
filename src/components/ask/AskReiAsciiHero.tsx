import { useEffect, useRef, useState } from "react";
import reiSprite from "@/assets/ask/rei-ask-sprite.webp.asset.json";

/**
 * Banner for the /ask page: Rei's four-seasons scene rendered as ASCII glyphs,
 * cropped so Rei sits in the centre. The drawing engine loads on demand so the
 * rest of the page never waits for it.
 */
const AskReiAsciiHero = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    import("./reiSeasonsEngine")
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
        className="absolute inset-0 block h-full w-full transition-opacity duration-700"
        style={{ opacity: ready ? 1 : 0 }}
      />
      <h1
        className="absolute left-4 top-3 sm:left-5 sm:top-4 m-0 text-sm font-semibold"
        style={{
          fontFamily: "'SF Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace",
          color: "#f0ede8",
          letterSpacing: "0.04em",
          textShadow: "0 1px 6px rgba(0,0,0,0.75)",
        }}
      >
        &gt; AskRei
      </h1>
    </div>
  );
};

export default AskReiAsciiHero;
