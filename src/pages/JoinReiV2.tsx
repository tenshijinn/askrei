import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HomeParallaxHero } from '@/components/joinrei/HomeParallaxHero';
import { ScrollVideoHero } from '@/components/joinrei/ScrollVideoHero';
import { HomeAggregation } from '@/components/joinrei/HomeAggregation';
import { HomeReferral } from '@/components/joinrei/HomeReferral';
import { HomeAgentTabs } from '@/components/joinrei/HomeAgentTabs';
import { HomeDiamondScore } from '@/components/joinrei/HomeDiamondScore';
import { HomeDemoSection } from '@/components/joinrei/HomeDemoSection';

const JoinReiV2 = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('ask');
    if (raw) navigate(`/ask?ask=${raw}`, { replace: true });
  }, [navigate]);
  return (
    <div className="rei-theme home-page h-screen overflow-y-scroll snap-y snap-mandatory scrollbar-hide bg-background">
      <HomeParallaxHero />
      <ScrollVideoHero />
      <div className="home-following-titles contents">
        <HomeAggregation />
        <HomeAgentTabs />
        <HomeDiamondScore />
        <HomeReferral />
        <HomeDemoSection />
      </div>
    </div>
  );
};

export default JoinReiV2;
