import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { blogPosts } from '@/pages/blogPosts';
import FeaturedImagePlaceholder from '@/components/FeaturedImagePlaceholder';

export const scrollToHowItWorks = () => {
  const target = document.getElementById('how');
  const scroller = target?.closest('.snap-y') as HTMLElement | null;
  if (!target || !scroller) return;
  const top =
    scroller.scrollTop +
    target.getBoundingClientRect().top -
    scroller.getBoundingClientRect().top +
    scroller.clientHeight * 2;
  scroller.scrollTo({ top, behavior: 'smooth' });
};

const LondonClock = () => {
  const [time, setTime] = useState('--:--');
  useEffect(() => {
    const tick = () =>
      setTime(
        new Date().toLocaleTimeString('en-GB', {
          timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', second: '2-digit',
        }),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <div className="rh-clock">London <span>{time}</span></div>;
};

export const HeroNav = () => {
  const latestArticle = blogPosts[0];
  const navRef = useRef<HTMLElement>(null);
  const linksRef = useRef<HTMLUListElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const ddTimer = useRef<number>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [ddOpen, setDdOpen] = useState(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
        setDdOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setDdOpen(false);
      }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(ddTimer.current);
    };
  }, []);

  const movePill = (e: React.SyntheticEvent<HTMLElement>) => {
    const pill = pillRef.current;
    const wrap = linksRef.current;
    if (!pill || !wrap) return;
    const r = e.currentTarget.getBoundingClientRect();
    const p = wrap.getBoundingClientRect();
    pill.style.width = `${r.width}px`;
    pill.style.transform = `translateX(${r.left - p.left}px)`;
    pill.style.opacity = '1';
  };
  const hover = { onMouseEnter: movePill, onFocus: movePill };

  const openDd = (open: boolean) => {
    setDdOpen(open);
    if (open) setMenuOpen(false);
  };
  const goHow = () => {
    setMenuOpen(false);
    scrollToHowItWorks();
  };

  return (
    <nav ref={navRef} className={`rh-nav${menuOpen ? ' open' : ''}`} aria-label="Main">
      <div className="rh-bar">
        <Link className="rh-logo" to="/" aria-label="Rei home">Rei</Link>
        <ul
          className="rh-links"
          ref={linksRef}
          onMouseLeave={() => pillRef.current && (pillRef.current.style.opacity = '0')}
        >
          <span className="rh-hover-pill" ref={pillRef} aria-hidden="true" />
          <li><Link className="rh-top" to="/ask" {...hover}>Try Rei</Link></li>
          <li><button type="button" className="rh-top" onClick={goHow} {...hover}>How Rei Works</button></li>
          <li><Link className="rh-top" to="/earn" {...hover}>Earning Calculator</Link></li>
          <li
            className={`rh-dd${ddOpen ? ' open' : ''}`}
            onMouseEnter={() => { window.clearTimeout(ddTimer.current); openDd(true); }}
            onMouseLeave={() => { ddTimer.current = window.setTimeout(() => setDdOpen(false), 180); }}
          >
            <button
              type="button"
              className="rh-top"
              aria-expanded={ddOpen}
              aria-haspopup="true"
              onClick={(e) => { e.stopPropagation(); openDd(!ddOpen); }}
              {...hover}
            >
              Grow Your Project
              <svg className="rh-chev" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 3.5l3 3 3-3" /></svg>
            </button>
            <ul className="rh-menu" role="menu">
              <li role="none"><Link role="menuitem" to="/joinrei">Promote Bounty <small>Get your bounty in front of hunters</small></Link></li>
              <li role="none"><Link role="menuitem" to="/diamond">Scan 'Diamond Hand' Wallet <small>Check a wallet’s holding and selling patterns</small></Link></li>
              <li role="none"><Link role="menuitem" to="/agents">Use Agents <small>Put Rei agents to work on your project</small></Link></li>
            </ul>
          </li>
        </ul>
        <button
          type="button"
          className="rh-grid-btn"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={(e) => { e.stopPropagation(); setDdOpen(false); setMenuOpen((o) => !o); }}
        >
          <span className="rh-dots">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span>
        </button>
      </div>
      <div className="rh-panel">
        <div>
          <div className="rh-panel-inner" {...(menuOpen ? {} : { inert: '' as unknown as boolean })}>
            <div className="rh-mobile-only">
              <h6>Navigate</h6>
              <ul>
                <li><Link to="/ask">Try Rei <span>→</span></Link></li>
                <li><button type="button" onClick={goHow}>How Rei Works <span>↓</span></button></li>
                <li><Link to="/earn">Earning Calculator <span>→</span></Link></li>
                <li><Link to="/joinrei">Promote Bounty <span>→</span></Link></li>
                <li><Link className="rh-scan-link" to="/diamond">Scan 'Diamond Hand' Wallet <small>Check a wallet’s holding and selling patterns</small></Link></li>
                <li><Link to="/agents">Use Agents <span>→</span></Link></li>
              </ul>
            </div>
            {latestArticle && <div className="rh-feature-col">
              <h6>Featured</h6>
              <Link className="rh-feature" to={`/articles/${latestArticle.slug}`} onClick={() => setMenuOpen(false)}>
                {latestArticle.image ? (
                  <img src={latestArticle.image} alt={latestArticle.title} loading="lazy" />
                ) : (
                  <FeaturedImagePlaceholder title={latestArticle.title} compact />
                )}
                <b>{latestArticle.title} →</b>
              </Link>
            </div>}
            <div>
              <h6>Resources</h6>
              <ul>
                <li><Link to="/articles">Learn <span>Articles</span></Link></li>
                <li><Link to="/docs">Docs <span>→</span></Link></li>
              </ul>
            </div>
            <div>
              <h6>Elsewhere</h6>
              <ul>
                <li><a href="https://x.com/AskRei_" target="_blank" rel="noopener noreferrer">X / Twitter <span>↗</span></a></li>
              </ul>
              <LondonClock />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};
