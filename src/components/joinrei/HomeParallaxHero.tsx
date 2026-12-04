import { HomeTypeTitle } from './HomeTypeTitle';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import heroBack from '@/assets/joinrei/hero-back-1.webp.asset.json';
import { formatBountyRangeUsd } from '@/lib/bountyAverage';
import { HeroNav } from './HeroNav';
import { HeroChatPreview } from './HeroChatPreview';
import { relativeParts, useHeroFeed, usePlatformTotals } from './useHeroStats';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Counts up once when the live number first arrives; later refreshes just swap the value.
const CountUp = ({ value, decimals = 0 }: { value: number; decimals?: number }) => {
  const [shown, setShown] = useState(prefersReducedMotion() ? value : 0);
  const done = useRef(prefersReducedMotion());
  useEffect(() => {
    if (done.current) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now() + 500;
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - start) / 1400));
      setShown(value * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
      else done.current = true;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{shown.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</>;
};

const compactUsd = (n: number): { value: number; decimals: number; unit: string } => {
  if (n >= 1_000_000) return { value: n / 1_000_000, decimals: 1, unit: 'M+' };
  if (n >= 1_000) return { value: n / 1_000, decimals: 1, unit: 'K+' };
  return { value: Math.round(n), decimals: 0, unit: '+' };
};

const Ago = ({ iso }: { iso: string }) => {
  const { n, unit } = relativeParts(iso);
  return <>{n ? <><b>{n}</b> </> : null}{unit}</>;
};

const icon = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const HomeParallaxHero = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const chatColRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef<HTMLDivElement>(null);

  const { data: feed } = useHeroFeed();
  const { data: totals } = usePlatformTotals();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((v) => v + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  // Scroll + pointer parallax, ported from the design. The page scrolls inside the snap container.
  useEffect(() => {
    const section = sectionRef.current;
    const bg = bgRef.current;
    const copy = copyRef.current;
    const chat = chatColRef.current;
    const stats = statsRef.current;
    if (!section || !bg || !copy || !chat || !stats || prefersReducedMotion()) return;
    const scroller = (section.closest('.snap-y') as HTMLElement | null) ?? document.documentElement;

    let mx = 0, my = 0, cmx = 0, cmy = 0, raf = 0, visible = true;
    const fine = window.matchMedia('(hover: hover)').matches;
    const onMove = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    };
    const onLeave = () => { mx = 0; my = 0; };
    if (fine) {
      section.addEventListener('pointermove', onMove);
      section.addEventListener('pointerleave', onLeave);
    }

    const frame = () => {
      const vh = window.innerHeight;
      const y = Math.min(scroller.scrollTop, vh * 1.2);
      const p = y / vh;
      cmx += (mx - cmx) * 0.06;
      cmy += (my - cmy) * 0.06;
      if (window.innerWidth <= 1100) {
        // Stacked layout: only the photo moves, content stays solid and readable.
        bg.style.transform = `translate3d(0,${y * 0.25}px,0) scale(1.02)`;
        for (const el of [copy, chat, stats]) { el.style.transform = ''; el.style.opacity = ''; }
      } else {
        bg.style.transform = `translate3d(${cmx * -22}px,${y * 0.38 + cmy * -14}px,0) scale(${1.01 + p * 0.06})`;
        copy.style.transform = `translate3d(0,${y * -0.18}px,0)`;
        copy.style.opacity = String(Math.max(0, 1 - p * 1.4));
        chat.style.transform = `translate3d(0,${y * -0.22}px,0)`;
        chat.style.opacity = String(Math.max(0, 1 - p * 1.1));
        stats.style.transform = `translate3d(0,${y * -0.3}px,0)`;
        stats.style.opacity = String(Math.max(0, 1 - p * 1.6));
      }
      if (visible) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (visible && !was) raf = requestAnimationFrame(frame);
    });
    io.observe(section);
    raf = requestAnimationFrame(frame);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const stats = feed?.stats;
  useEffect(() => {
    const range = rangeRef.current;
    if (!range) return;
    const fit = () => {
      range.style.fontSize = '';
      const base = parseFloat(getComputedStyle(range).fontSize);
      if (range.scrollWidth > range.clientWidth && range.clientWidth > 0) {
        range.style.fontSize = `${Math.floor(base * range.clientWidth / range.scrollWidth * 10) / 10}px`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    if (range.parentElement) observer.observe(range.parentElement);
    window.addEventListener('resize', fit);
    let active = true;
    document.fonts.ready.then(() => { if (active) fit(); });
    return () => {
      active = false;
      observer.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [stats?.lowest, stats?.highest]);
  const latest = feed?.latest;
  const count = totals?.lifetime_bounties ?? null;
  const worth = totals?.lifetime_value_usd != null && Number(totals.lifetime_value_usd) > 0
    ? compactUsd(Number(totals.lifetime_value_usd))
    : null;

  return (
    <section ref={sectionRef} className="rh snap-start">
      <div className="rh-bg" ref={bgRef}>
        <img
          src={heroBack.url}
          alt="Rei, in a red hooded cloak, holding a glowing golden apple on misty hills at dusk"
          fetchPriority="high"
        />
      </div>

      <a className="rh-corner" href="https://x.com/AskRei_" target="_blank" rel="noopener noreferrer" aria-label="Message Rei on X">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
        <span className="rh-tip">DM @AskRei_</span>
      </a>
      <HeroNav />

      <div className="rh-inner">
        <div className="rh-stats" ref={statsRef}>
          <div className="rh-stat rh-load" style={{ animationDelay: '.15s' }}>
            <div className="k">Latest Bounty
              <svg {...icon}><path d="M8 15H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3" /><path d="M12 20V9m-4 4 4-4 4 4" /></svg>
            </div>
            <div>
              <div className="v">
                {latest ? <><span className="u">{latest.prefix}</span>{latest.value}<span className="u">{latest.suffix}</span></> : '—'}
              </div>
              <div className="m">{feed?.latestAt ? <>synced <Ago iso={feed.latestAt} /></> : '\u00a0'}</div>
            </div>
          </div>
          <div className="rh-stat rh-load" style={{ animationDelay: '.22s' }}>
            <div className="k">Avg Bounty Size
              <svg {...icon}><path d="M4 19h16" /><path d="M7 15v-3m5 3V7m5 8v-5" /></svg>
            </div>
            <div>
              <div className="v">
                {stats?.average != null ? <><span className="u">$</span><CountUp value={Math.round(stats.average)} /></> : '—'}
              </div>
              <div className="m">{stats?.priced ? <>avg of last <b>{stats.priced}</b> bounties</> : '\u00a0'}</div>
            </div>
          </div>
          <div className="rh-stat rh-load" style={{ animationDelay: '.29s' }}>
            <div className="k">MIN-MAX BOUNTY
              <svg {...icon}><path d="M4 12h16" /><circle cx="7" cy="12" r="2.2" /><circle cx="17" cy="12" r="2.2" /></svg>
            </div>
            <div>
              <div className="v" ref={rangeRef}>
                {stats?.lowest != null && stats.highest != null ? (
                  <>
                    <span className="u">$</span>{formatBountyRangeUsd(stats.lowest).slice(1)}
                    <span className="u">–$</span>{formatBountyRangeUsd(stats.highest).slice(1)}
                  </>
                ) : '—'}
              </div>
              <div className="m rh-range-note">{stats?.priced ? <>min-max reward over last <b>{stats.priced}</b></> : '\u00a0'}</div>
            </div>
          </div>
          <div className="rh-stat rh-load" style={{ animationDelay: '.36s' }}>
            <div className="k">Aggregated
              <svg {...icon}><ellipse cx="12" cy="6.5" rx="7" ry="2.8" /><path d="M5 6.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5M5 11.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5" /></svg>
            </div>
            <div>
              <div className="v">
                {worth ? <><span className="u">$</span><CountUp value={worth.value} decimals={worth.decimals} /><span className="u">{worth.unit}</span></> : '—'}
              </div>
              <div className="m">
                {count != null ? <><b>{count.toLocaleString('en-US')}</b> bounties</> : '\u00a0'}
                {count != null && totals?.updated_at ? <> · <Ago iso={totals.updated_at} /></> : null}
              </div>
            </div>
          </div>
        </div>

        <div className="rh-col left" ref={copyRef}>
          <div className="rh-term rh-load" style={{ animationDelay: '.3s' }}>
            <p>stop the <strong>endless search</strong> to earn crypto.</p>
            <p>find 1,000+ bounties in your chat.</p>
            {count != null ? (
              <p className="gap">
                <b><CountUp value={count} /> bounties</b> aggregated
                {worth ? <> worth <b>$<CountUp value={worth.value} decimals={worth.decimals} />{worth.unit}</b></> : null}
              </p>
            ) : null}
          </div>
          <Link className="rh-btn rh-load" style={{ animationDelay: '.45s' }} to="/rei">
            <span className="arr" aria-hidden="true">&gt;</span> Start Search
          </Link>
        </div>

        <div className="rh-col right" ref={chatColRef}>
          <HomeTypeTitle as="h1" className="rh-h1">
            find bounties, earn crypto{' '}<br />
            in one chatbot — just <span className="hl">AskRei</span>
          </HomeTypeTitle>
          <HeroChatPreview bounties={feed?.bounties ?? []} average={stats?.average ?? null} priced={stats?.priced ?? 0} />
        </div>
      </div>
    </section>
  );
};
