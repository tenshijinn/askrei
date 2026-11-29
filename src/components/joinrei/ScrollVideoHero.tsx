import { useEffect, useRef, useState } from 'react';
import { ScrollFadeIn } from './ScrollFadeIn';
import reiLogo from '@/assets/joinrei/rei-logo.png';
import twitterVerifiedBadge from '@/assets/joinrei/twitter-verified-badge.png';
import arubaito from '@/assets/joinrei/logo-bar-arubaito.png';
import ignyte from '@/assets/joinrei/logo-bar-ignyte.png';
import solanaFoundation from '@/assets/joinrei/logo-bar-solana-foundation.png';
import txSolAsset from '@/assets/joinrei/tx-sol.png.asset.json';
import txUsdgAsset from '@/assets/joinrei/tx-usdg.png.asset.json';
import txUsdcAsset from '@/assets/joinrei/tx-usdc.png.asset.json';
import hiwIcon1 from '@/assets/joinrei/rei-icon4.png.asset.json';
import hiwIcon2 from '@/assets/joinrei/rei-icon2.png.asset.json';
import hiwIcon3 from '@/assets/joinrei/rei-logo3.png.asset.json';
import hiwIcon4 from '@/assets/joinrei/rei-icon.png.asset.json';

const SCROLL_FRAME_COUNT = 60;
const getScrollFrameSrc = (index: number) =>
  `/scroll-rei-frames/frame-${String(index + 1).padStart(3, '0')}.jpg`;

const TX_ITEMS = [
  { src: txSolAsset.url, alt: '+5.5 SOL received', threshold: 0 },
  { src: txUsdgAsset.url, alt: '+3120 USDG received', threshold: 16 },
  { src: txUsdcAsset.url, alt: '+1847 USDC received', threshold: 40 },
];

const TxStack = ({ frameIndex }: { frameIndex: number }) => (
  <div className="absolute bottom-6 left-6 z-30 flex flex-col gap-1.5 w-[min(320px,38%)] pointer-events-none">
    {TX_ITEMS.map((tx, i) => {
      const visible = frameIndex >= tx.threshold;
      return (
        <img
          key={i}
          src={tx.src}
          alt={tx.alt}
          className="w-full h-auto drop-shadow-2xl"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(12px)',
            transition: 'opacity 500ms ease-out, transform 500ms ease-out',
          }}
        />
      );
    })}
  </div>
);


const SimplePill = ({ label }: { label: string }) => (
  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#181818] border border-primary/20">
    <span className="text-xs text-cream/80 font-mono">{label}</span>
  </div>
);

const VerifiedLoginPill = () => (
  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#181818] border border-primary/20">
    <svg className="h-3.5 w-3.5 text-cream" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
    <img src={twitterVerifiedBadge} alt="" className="h-3.5 w-3.5 object-contain" />
    <span className="text-xs text-cream/80 font-mono">Verified Login</span>
  </div>
);

const MatchesSkillsPill = () => (
  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#181818] border border-primary/20">
    <svg className="h-3.5 w-3.5 text-cream" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 12l2 2 4-4" />
      <line x1="3" y1="9" x2="21" y2="9" />
    </svg>
    <span className="text-xs text-cream/80 font-mono">Matched to You</span>
  </div>
);

const MiniFrame = ({
  title,
  children,
  extra,
  icon,
}: {
  title: string;
  children: React.ReactNode;
  extra?: React.ReactNode;
  icon?: string;
}) => (
  <div className="rounded-xl border-[0.5px] border-white/10 p-4 bg-[#141414]/60 backdrop-blur-sm flex items-center gap-4 h-full min-h-[150px]">
    {icon && (
      <div className="shrink-0 w-[30%] max-w-[120px] aspect-square rounded-lg overflow-hidden bg-black/40 flex items-center justify-center">
        <img
          src={icon}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain"
        />
      </div>
    )}

    <div className="min-w-0 flex-1 text-left flex flex-col justify-center">
      <h3 className="text-sm md:text-base font-light leading-tight mb-1" style={{ color: '#898377' }}>{title}</h3>
      <p className="text-[11px] md:text-xs font-mono leading-relaxed" style={{ color: '#898377' }}>{children}</p>
      {extra && <div className="mt-2 flex flex-wrap gap-2">{extra}</div>}
    </div>
  </div>

);

export const ScrollVideoHero = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const frameRef = useRef(0);
  const [frameIndex, setFrameIndex] = useState(0);

  // Scrub through exported video frames. Chromium can stall on currentTime
  // scrubbing, while frame images stay perfectly tied to scroll progress.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const scroller = getScrollParent(section);

    const tick = () => {
      rafRef.current = null;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height - vh;
      const scrolled = Math.min(Math.max(-rect.top, 0), total);
      const progress = total > 0 ? scrolled / total : 0;
      const nextFrame = Math.min(
        SCROLL_FRAME_COUNT - 1,
        Math.max(0, Math.round(progress * (SCROLL_FRAME_COUNT - 1)))
      );
      if (nextFrame !== frameRef.current) {
        frameRef.current = nextFrame;
        setFrameIndex(nextFrame);
      }
    };

    const onScroll = () => {
      if (rafRef.current == null) rafRef.current = requestAnimationFrame(tick);
    };

    onScroll();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      scroller.removeEventListener('scroll', onScroll as EventListener);
      window.removeEventListener('resize', onScroll);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    const preloadWindow = 8;
    for (let i = 1; i <= preloadWindow; i += 1) {
      const next = Math.min(SCROLL_FRAME_COUNT - 1, frameIndex + i);
      const img = new Image();
      img.src = getScrollFrameSrc(next);
    }
  }, [frameIndex]);

  return (
    <section ref={sectionRef} id="how" className="relative bg-[#0a0a0a]" style={{ height: '300vh' }}>
      {/* snap markers — one per parallax stage */}
      <div className="absolute left-0 w-px h-px snap-start pointer-events-none" style={{ top: 0 }} />
      <div className="absolute left-0 w-px h-px snap-start pointer-events-none" style={{ top: '100vh' }} />
      <div className="absolute left-0 w-px h-px snap-start pointer-events-none" style={{ top: '200vh' }} />

      <div className="sticky top-0 h-screen w-full grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
        {/* LEFT — track that translates with scroll */}
        <div className="relative h-screen overflow-hidden">
          <div className="absolute inset-0 will-change-transform" id="scroll-left-track">
            <LeftPanelTrack />
          </div>
        </div>

        {/* RIGHT — sticky scrubbing video */}
        <div className="relative h-screen bg-black hidden lg:block">
          <img
            src={getScrollFrameSrc(frameIndex)}
            alt="Rei scroll animation"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute top-4 right-4 z-30 bg-[#0a0a0a] p-2">
            <img src={reiLogo} alt="Rei AI" className="h-12 lg:h-16 w-auto block" />
          </div>
          <TxStack frameIndex={frameIndex} />

        </div>
      </div>

      <LeftTrackController sectionRef={sectionRef} />
    </section>
  );
};

const getScrollParent = (el: HTMLElement): HTMLElement | Window => {
  let node: HTMLElement | null = el.parentElement;
  while (node) {
    const style = getComputedStyle(node);
    if (/(auto|scroll|overlay)/.test(style.overflowY)) return node;
    node = node.parentElement;
  }
  return window;
};



const LeftPanelTrack = () => (
  <div className="flex flex-col text-primary">
    {/* Block 1: single centred line */}
    <div className="h-screen w-full flex items-center justify-center px-8 lg:px-12 xl:px-16">
      <p
        className="text-center text-lg sm:text-xl lg:text-2xl text-primary"
        style={{ fontFamily: "Consolas, 'SF Mono', Menlo, monospace" }}
      >
        find a 1000 bounties in your chat
      </p>
    </div>

    {/* Block 2: Logo bar — centered */}
    <div className="h-screen w-full flex flex-col justify-center items-center px-8 lg:px-12 xl:px-16">
      <h2 className="text-xs font-mono text-primary/50 tracking-widest uppercase mb-12 text-center">
        Backed by
      </h2>
      <div className="flex flex-col gap-12 items-center justify-center w-full">
        <a href="https://arubaito.app" target="_blank" rel="noopener noreferrer" className="opacity-90 hover:opacity-100 transition-opacity">
          <img src={arubaito} alt="Arubaito" className="h-12 lg:h-14 w-auto object-contain" />
        </a>
        <img src={ignyte} alt="IGNYTE - 1 of 15 / 3000" className="h-12 lg:h-14 w-auto object-contain opacity-90" />
        <img src={solanaFoundation} alt="Solana Foundation" className="h-12 lg:h-14 w-auto object-contain opacity-90" />
      </div>
    </div>

    {/* Block 3: How it works — centered */}
    <div className="h-screen w-full flex flex-col justify-center items-center px-8 lg:px-12 xl:px-16">
      <ScrollFadeIn>
        <h2 className="text-[1.5rem] md:text-[1.75rem] lg:text-[2rem] font-light leading-tight mb-4 text-center" style={{ color: '#898377' }}>
          How it works
        </h2>
      </ScrollFadeIn>
      <div className="flex flex-col gap-2.5 w-full max-w-md mx-auto">
        <ScrollFadeIn delay={100}>
          <MiniFrame
            icon={hiwIcon1.url}
            title="1000 Bounties in Your Chat"
            extra={
              <>
                <SimplePill label="Galxe" />
                <SimplePill label="Zealy" />
                <SimplePill label="TaskOn" />
                <SimplePill label="Earn" />
              </>
            }
          >
            Rei aggregates bounties for you, just ask "what's the latest bounties?".
          </MiniFrame>
        </ScrollFadeIn>
        <ScrollFadeIn delay={200}>
          <MiniFrame icon={hiwIcon2.url} title="Bounties match your skills." extra={<MatchesSkillsPill />}>
            SkillSync reveals bounties matched to your skills and wallet activity
          </MiniFrame>
        </ScrollFadeIn>
        <ScrollFadeIn delay={300}>
          <MiniFrame
            icon={hiwIcon3.url}
            title="Get verified, Get prioritised."
            extra={
              <>
                <VerifiedLoginPill />
              </>
            }
          >
            Higher Diamond Hand Score matches you to better bounties.
          </MiniFrame>
        </ScrollFadeIn>
        <ScrollFadeIn delay={400}>
          <MiniFrame icon={hiwIcon4.url} title="Find Highest Paying Bounties">
            Time is money. Rei filters for highest paying rewards automatically.
          </MiniFrame>
        </ScrollFadeIn>
      </div>
      <ScrollFadeIn delay={500}>
        <button
          className="btn-manga btn-manga-primary px-6 py-2 mt-4"
          onClick={() => (window.location.href = '/rei')}
        >
          Signup
        </button>
      </ScrollFadeIn>
    </div>
  </div>

);

const LeftTrackController = ({ sectionRef }: { sectionRef: React.RefObject<HTMLDivElement> }) => {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const track = section.querySelector<HTMLDivElement>('#scroll-left-track');
    if (!track) return;
    const scroller = getScrollParent(section);

    let raf: number | null = null;
    const update = () => {
      raf = null;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height - vh;
      const scrolled = Math.min(Math.max(-rect.top, 0), total);
      const progress = total > 0 ? scrolled / total : 0;
      const offset = progress * (2 * vh);
      track.style.transform = `translate3d(0, ${-offset}px, 0)`;
    };
    const onScroll = () => {
      if (raf == null) raf = requestAnimationFrame(update);
    };
    update();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      scroller.removeEventListener('scroll', onScroll as EventListener);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [sectionRef]);
  return null;
};

