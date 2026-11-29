import { HomeTypeTitle } from './HomeTypeTitle';
import { useState, useEffect } from 'react';
import { ScrollFadeIn } from './ScrollFadeIn';
import reiFlowDiagram from '@/assets/joinrei/rei-aggregation-home.png';

const rotatingPhrases = ['campaign platforms', 'across chains', 'communities'];

export const HomeAggregation = () => {
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % rotatingPhrases.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="min-h-screen snap-start relative flex items-center justify-center overflow-hidden bg-black py-10">
      <div className="container mx-auto px-8 lg:px-16 flex flex-col h-full justify-center">
        <ScrollFadeIn>
          <HomeTypeTitle as="h2" className="text-[2rem] md:text-[2.25rem] lg:text-[2.5rem] xl:text-[2.75rem] font-light text-primary text-center leading-tight mb-6">
            Find Campaigns from Across{' '}
            <span 
              className="text-home-accent"
            >
              {rotatingPhrases[phraseIndex]}
            </span>
          </HomeTypeTitle>
        </ScrollFadeIn>

        <ScrollFadeIn delay={200}>
          <div className="flex justify-center">
            <img 
              src={reiFlowDiagram} 
              alt="Rei Aggregation Flow - Blockchains to Project Campaigns to Aggregation Layer to Talent" 
              className="w-full max-w-5xl mx-auto object-contain max-h-[68vh]"
            />
          </div>
        </ScrollFadeIn>

        <ScrollFadeIn delay={300}>
          <div className="flex justify-center mt-4">
            <button 
              className="btn-manga btn-manga-primary px-8 py-3"
              onClick={() => window.location.href = '/rei'}
            >
              Signup
            </button>
          </div>
        </ScrollFadeIn>
      </div>
    </section>
  );
};
