import { Children, cloneElement, isValidElement, useEffect, useRef, useState, type ReactNode } from 'react';

const titleText = (children: ReactNode): string => Children.toArray(children).map((child): string => {
  if (typeof child === 'string' || typeof child === 'number') return String(child).toLowerCase();
  if (isValidElement<{ children?: ReactNode }>(child)) return titleText(child.props.children);
  return '';
}).join('');

/** Reserve the complete title's layout while revealing letters as it enters view. */
export const HomeTypeTitle = ({ as: Tag = 'h2', children, className = '', rotatingPhrases }: {
  as?: 'h1' | 'h2' | 'h3'; children: ReactNode; className?: string; rotatingPhrases?: readonly string[];
}) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const text = titleText(children);
  const [visible, setVisible] = useState(false);
  const [letters, setLetters] = useState(0);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const phrase = rotatingPhrases?.[phraseIndex]?.toLowerCase() ?? '';

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.6 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let timer = 0;
    let cancelled = false;
    let activeIndex = 0;
    const start = performance.now();
    const cycle = (count: number, deleting: boolean) => {
      if (cancelled || media.matches || !rotatingPhrases?.length) return;
      const activePhrase = rotatingPhrases[activeIndex].toLowerCase();
      setLetters(text.length + count);
      if (!deleting && count === activePhrase.length) {
        timer = window.setTimeout(() => cycle(count, true), 2400);
      } else if (deleting && count === 0) {
        activeIndex = (activeIndex + 1) % rotatingPhrases.length;
        setPhraseIndex(activeIndex);
        timer = window.setTimeout(() => cycle(0, false), 200);
      } else {
        timer = window.setTimeout(() => cycle(count + (deleting ? -1 : 1), deleting), deleting ? 40 : 65);
      }
    };
    const totalLength = text.length + (rotatingPhrases?.[0]?.length ?? 0);
    const reveal = () => {
      if (media.matches) { setLetters(totalLength); return; }
      const count = Math.min(totalLength, Math.floor((performance.now() - start) / 24));
      setLetters(count);
      if (count < totalLength) frame = requestAnimationFrame(reveal);
      else if (rotatingPhrases?.length) cycle(rotatingPhrases[0].length, false);
    };
    setPhraseIndex(0);
    setLetters(media.matches ? totalLength : 0);
    if (visible) frame = requestAnimationFrame(reveal);
    const onMotionChange = () => { if (media.matches) { clearTimeout(timer); setLetters(text.length + (rotatingPhrases?.[activeIndex]?.length ?? 0)); } };
    media.addEventListener('change', onMotionChange);
    return () => { cancelled = true; clearTimeout(timer); cancelAnimationFrame(frame); media.removeEventListener('change', onMotionChange); };
  }, [visible, text, rotatingPhrases]);

  let index = 0;
  const render = (nodes: ReactNode): ReactNode => Children.map(nodes, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return Array.from(String(child).toLowerCase()).map((letter) => {
        const position = index++;
        return <span key={position} className={position < letters ? 'home-type-letter' : 'home-type-letter home-type-hidden'}>{letter}</span>;
      });
    }
    if (isValidElement<{ children?: ReactNode }>(child)) return cloneElement(child, {}, render(child.props.children));
    return child;
  });

  return <Tag ref={ref} className={`home-type-title ${className}`} aria-label={`> ${text}${phrase}`}>
    <span aria-hidden="true" className="home-title-prompt">&gt; </span>
    <span aria-hidden="true">{render(children)}</span>
    {rotatingPhrases?.length ? <span aria-hidden="true" className="inline-grid text-home-accent align-top">
      {rotatingPhrases.map((item) => <span key={item} className="invisible col-start-1 row-start-1">{item.toLowerCase()}</span>)}
      <span className="col-start-1 row-start-1">{Array.from(phrase).map((letter, position) => <span key={position} className={text.length + position < letters ? 'home-type-letter' : 'home-type-letter home-type-hidden'}>{letter}</span>)}</span>
    </span> : null}
  </Tag>;
};