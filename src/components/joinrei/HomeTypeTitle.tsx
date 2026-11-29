import { Children, cloneElement, isValidElement, useEffect, useRef, useState, type ReactNode } from 'react';

const titleText = (children: ReactNode): string => Children.toArray(children).map((child): string => {
  if (typeof child === 'string' || typeof child === 'number') return String(child).toLowerCase();
  if (isValidElement<{ children?: ReactNode }>(child)) return titleText(child.props.children);
  return '';
}).join('');

/** Reserve the complete title's layout while revealing letters as it enters view. */
export const HomeTypeTitle = ({ as: Tag = 'h2', children, className = '' }: {
  as?: 'h1' | 'h2' | 'h3'; children: ReactNode; className?: string;
}) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const text = titleText(children);
  const [visible, setVisible] = useState(false);
  const [letters, setLetters] = useState(0);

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
    const start = performance.now();
    const reveal = () => {
      if (media.matches) { setLetters(text.length); return; }
      const count = Math.min(text.length, Math.floor((performance.now() - start) / 24));
      setLetters(count);
      if (count < text.length) frame = requestAnimationFrame(reveal);
    };
    setLetters(media.matches ? text.length : 0);
    if (visible) frame = requestAnimationFrame(reveal);
    const onMotionChange = () => { if (media.matches) setLetters(text.length); };
    media.addEventListener('change', onMotionChange);
    return () => { cancelAnimationFrame(frame); media.removeEventListener('change', onMotionChange); };
  }, [visible, text]);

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

  return <Tag ref={ref} className={`home-type-title ${className}`} aria-label={`> ${text}`}>
    <span aria-hidden="true" className="home-title-prompt">&gt; </span>
    <span aria-hidden="true">{render(children)}</span>
  </Tag>;
};