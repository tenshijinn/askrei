import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatAverageUsd } from '@/lib/bountyAverage';
import type { HeroBounty } from './useHeroStats';

type Item =
  | { kind: 'line'; id: number; who: string; text: string; rei: boolean; ts: string }
  | { kind: 'typing'; id: number }
  | { kind: 'card'; id: number; bounty: HeroBounty; delay: number };

const ME = '@you';
const TILE_COLORS = ['#E8C4B8', '#9fd3c7', '#f2d28b', '#c9b8f0', '#a8c7f0'];
const DEV = /dev|code|rust|solana|build|contract|engineer|frontend|backend|audit/i;
const SOCIAL = /social|thread|content|writ|quest|twitter|creator|video|community|design/i;

const tileColor = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return TILE_COLORS[h % TILE_COLORS.length];
};
const tileLetter = (b: HeroBounty) => ((b.company || b.title).match(/[A-Za-z0-9]/)?.[0] ?? '•').toUpperCase();
const ts = () => new Date().toLocaleTimeString('en-GB', { hour12: false });
const haystack = (b: HeroBounty) => `${b.title} ${b.tags.join(' ')}`;

interface Props {
  bounties: HeroBounty[];
  average: number | null;
  priced: number;
}

export const HeroChatPreview = ({ bounties, average, priced }: Props) => {
  const [items, setItems] = useState<Item[]>([]);
  const [input, setInput] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);
  const opened = useRef(false);
  const dataRef = useRef({ bounties, average, priced });
  dataRef.current = { bounties, average, priced };

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [items]);

  const addLine = useCallback((who: string, text: string, rei = false) => {
    setItems((list) => [...list, { kind: 'line', id: nextId.current++, who, text, rei, ts: ts() }]);
  }, []);

  const reiReply = useCallback((text: string, list?: HeroBounty[], delay = 900) => {
    const typingId = nextId.current++;
    setItems((cur) => [...cur, { kind: 'typing', id: typingId }]);
    timers.current.push(
      window.setTimeout(() => {
        setItems((cur) => [
          ...cur.filter((i) => i.id !== typingId),
          { kind: 'line', id: nextId.current++, who: '@rei', text, rei: true, ts: ts() },
          ...(list ?? []).map((bounty, i): Item => ({ kind: 'card', id: nextId.current++, bounty, delay: i * 0.08 })),
        ]);
      }, delay),
    );
  }, []);

  const respond = useCallback((q: string) => {
    const { bounties: all, average: avg, priced: n } = dataRef.current;
    const m = q.toLowerCase();
    const pick = (count: number) => [...all].sort(() => Math.random() - 0.5).slice(0, count);
    const match = (re: RegExp) => {
      const found = all.filter((b) => re.test(haystack(b))).slice(0, 4);
      return found.length ? found : pick(3);
    };
    if (m === '/clear') return setItems([]);
    if (m === '/help') return reiReply('commands: /bounties · /dev · /social · /clear — or just ask in plain English.');
    if (!all.length) return reiReply('Bounties are still loading — open the full chat to search them all.');
    if (DEV.test(m)) return reiReply('Here are dev bounties that match your skills:', match(DEV));
    if (SOCIAL.test(m)) return reiReply('Content & quest bounties live right now:', match(SOCIAL));
    if (/earn|how much|money|usdc|pay/.test(m)) {
      const top = [...all].filter((b) => b.usd != null).sort((a, b) => (b.usd ?? 0) - (a.usd ?? 0)).slice(0, 2);
      const lead = avg != null ? `Average bounty is ${formatAverageUsd(avg)} across the last ${n} — h` : 'H';
      return reiReply(`${lead}ere are a few higher-paying ones:`, top.length ? top : pick(2));
    }
    if (/^(hi|hey|gm|hello)/.test(m)) return reiReply('gm! Tell me your skills and I’ll find bounties for you. Try "find dev bounties".');
    return reiReply('Here are some bounties you might like:', pick(3));
  }, [reiReply]);

  // Opening conversation, once real bounties have loaded.
  useEffect(() => {
    if (opened.current || !bounties.length) return;
    opened.current = true;
    timers.current.push(
      window.setTimeout(() => {
        addLine(ME, 'find bounties matching my skills');
        reiReply('Here are some bounties that match your skills:', dataRef.current.bounties.slice(0, 4), 1100);
      }, 1200),
    );
  }, [bounties.length, addLine, reiReply]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput('');
    if (q.toLowerCase() !== '/clear') addLine(ME, q);
    respond(q);
  };

  return (
    <div className="rh-chat rh-load" style={{ animationDelay: '.4s' }} role="region" aria-label="Rei chat preview">
      <div className="rh-chat-top">
        <div className="rh-lights" aria-hidden="true"><i /><i /><i /></div>
        <div className="rh-chat-title">rei.chat</div>
        <button
          className="rh-chat-clear"
          type="button"
          onClick={() => { setItems([]); inputRef.current?.focus(); }}
        >
          clear
        </button>
      </div>
      <div className="rh-chat-log" ref={logRef} aria-live="polite">
        {items.map((item) => {
          if (item.kind === 'typing') {
            return <div key={item.id} className="rh-line rh-typing"><span /><span /><span /></div>;
          }
          if (item.kind === 'line') {
            return (
              <div key={item.id} className="rh-line">
                <span className="ts">[{item.ts}]</span>
                <span className={`who${item.rei ? ' rei' : ''}`}>{item.who}</span>
                <span>{item.text}</span>
              </div>
            );
          }
          const b = item.bounty;
          return (
            <Link key={item.id} className="rh-bcard" to="/ask" style={{ animationDelay: `${item.delay}s` }}>
              <span className="rh-logo-t" style={{ background: tileColor(b.company || b.title) }}>{tileLetter(b)}</span>
              <span className="rh-bmeta">
                <b>{b.title}</b>
                {b.company ? <span className="sub">{b.company}</span> : null}
                {b.compensation ? <em className="rh-reward home-pill">{b.compensation}</em> : null}
              </span>
              <span className="rh-bopen">Open ↗</span>
            </Link>
          );
        })}
      </div>
      <form className="rh-chat-in" onSubmit={submit} autoComplete="off">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Message Rei"
          placeholder="type a message or /command…"
          maxLength={200}
        />
        <button type="submit">send</button>
      </form>
    </div>
  );
};
