import { HomePill as Pill } from './HomePill';
import { HomeTypeTitle } from './HomeTypeTitle';
import { ScrollFadeIn } from './ScrollFadeIn';
import diamondCards from '@/assets/joinrei/diamond-wallet-cards.png.asset.json';


const POINTS = [
  {
    title: 'How You Hold',
    body: 'We look at how long you keep your tokens. If you hold and do not dump, your score goes up.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4">
        <path d="M12 2l8 6-8 14-8-14 8-6z" />
      </svg>
    ),
  },
  {
    title: 'How You Join In',
    body: 'We look at how you take part in real communities across chains and platforms, not just one quick farm.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4">
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="10" r="2.5" />
        <path d="M3 19c0-3 3-5 6-5s6 2 6 5" />
      </svg>
    ),
  },
  {
    title: 'Real People Only',
    body: 'Bots and fake wallets get a low score. That means more bounties and airdrops are left for real people like you.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4">
        <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
];

export const HomeDiamondScore = () => (
  <section className="min-h-screen snap-start relative flex items-center overflow-hidden bg-[#0f0f0f]">
    <div className="grid lg:grid-cols-2 gap-0 items-center w-full">
      <div className="flex order-1 items-center justify-center px-8 lg:px-12 py-10 lg:py-16">
        <div className="w-full max-w-[520px]">
          <img src={diamondCards.url} alt="Stacked Diamond Hand wallet score cards" width={656} height={252} className="w-full h-auto object-contain" />
        </div>
      </div>

      <div className="space-y-6 order-2 px-8 lg:px-16">
        <ScrollFadeIn>
          <div className="text-[1.125rem] sm:text-[2rem] lg:text-[1.5rem] xl:text-[2rem] font-light text-primary leading-[1.2]">
            <HomeTypeTitle as="h2" className="whitespace-nowrap">
              your <span className="diamond-ice">diamond hand score</span>
            </HomeTypeTitle>
            <HomeTypeTitle as="h2">gets you paid</HomeTypeTitle>
          </div>
        </ScrollFadeIn>

        <ScrollFadeIn delay={100}>
          <p className="text-sm md:text-base font-mono text-primary/70 leading-relaxed">
            Rei scans your wallets and gives you a score out of 100. A better score means better
            bounties, and projects can see that you are a real, safe pick.
          </p>
        </ScrollFadeIn>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          {POINTS.map((p, i) => (
            <ScrollFadeIn key={p.title} delay={200 + i * 100}>
              <Pill icon={p.icon}>{p.title}</Pill>
            </ScrollFadeIn>
          ))}
        </div>

        <ScrollFadeIn delay={500}>
          <button
            className="btn-manga btn-manga-primary px-8 py-3 mt-2"
            onClick={() => (window.location.href = '/rei')}
          >
            Get My Score
          </button>
        </ScrollFadeIn>
      </div>
    </div>
  </section>
);
