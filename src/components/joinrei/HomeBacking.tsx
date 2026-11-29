import { HomeTypeTitle } from './HomeTypeTitle';
import arubaito from '@/assets/joinrei/logo-bar-arubaito.png';
import ignyte from '@/assets/joinrei/logo-bar-ignyte.png';
import superteam from '@/assets/joinrei/logo-bar-solana-foundation.png';
import taskon from '@/assets/joinrei/home-backing/taskon.png.asset.json';
import earn from '@/assets/joinrei/home-backing/earn.png.asset.json';
import galxe from '@/assets/joinrei/home-backing/galxe.png.asset.json';
import pumpfun from '@/assets/joinrei/home-backing/pumpfun.png.asset.json';
import ns from '@/assets/joinrei/home-backing/ns.png.asset.json';
import questn from '@/assets/joinrei/home-backing/questn.png.asset.json';
import zealy from '@/assets/joinrei/home-backing/zealy.png.asset.json';
import makefun from '@/assets/joinrei/home-backing/makefun.png.asset.json';
import scribble from '@/assets/joinrei/home-backing/scribble.png.asset.json';

const platforms = [
  { name: 'TaskOn', image: taskon },
  { name: 'Superteam Earn', image: earn },
  { name: 'Galxe', image: galxe },
  { name: 'pump.fun GO', image: pumpfun },
  { name: 'ns.com', image: ns },
  { name: 'QuestN', image: questn },
  { name: 'Zealy', image: zealy },
  { name: 'make.fun', image: makefun },
  { name: 'Scribble Network', image: scribble },
];

/** The second scroll stage: platform coverage followed by backing credentials. */
export const HomeBacking = () => (
  <div className="home-backing">
    <div className="home-backing-group">
      <HomeTypeTitle className="home-backing-title home-consolas">we support</HomeTypeTitle>
      <ul className="home-platform-logos" aria-label="Supported bounty platforms">
        {platforms.map(({ name, image }) => (
          <li key={name}><img src={image.url} alt={name} loading="lazy" decoding="async" /></li>
        ))}
      </ul>
    </div>
    <div className="home-backing-group">
      <HomeTypeTitle className="home-backing-title home-consolas">backed by</HomeTypeTitle>
      <ul className="home-backer-logos" aria-label="Backing credentials">
        <li><a href="https://arubaito.app" target="_blank" rel="noopener noreferrer" aria-label="Produced by Arubaito — Private Members Network Club"><img src={arubaito} alt="Produced by Arubaito — Private Members Network Club" loading="lazy" decoding="async" /></a></li>
        <li><img src={ignyte} alt="As seen in Dubai: IGNYTE | DIFC — 1 of 15 shortlisted from 3,000 applicants" loading="lazy" decoding="async" /></li>
        <li><img src={superteam} alt="Supported by Superteam UK — Solana" loading="lazy" decoding="async" /></li>
      </ul>
    </div>
  </div>
);