import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BOUNTY_AVERAGE_WINDOW, averageBountyUsd, bountyUsdValue } from '@/lib/bountyAverage';

export interface HeroBounty {
  id: string;
  title: string;
  company: string;
  compensation: string | null;
  tags: string[];
  usd: number | null;
}

// Rough USD estimates, only for picking the biggest reward in the newest batch.
const USD_RANK: Record<string, number> = {
  USD: 1, USDC: 1, USDT: 1, USDG: 1, DAI: 1, PYUSD: 1, BUSD: 1, FDUSD: 1, USDP: 1,
  SOL: 150, ETH: 3000, BTC: 60000, BNB: 500, MATIC: 0.7, POL: 0.7,
  ARB: 1, OP: 2, SUI: 1, APT: 8, AVAX: 30, JUP: 0.8, JTO: 3, PYTH: 0.4,
};

const formatNumber = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(0)}K`;
  if (Number.isInteger(n)) return n.toLocaleString('en-US');
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
};

export interface RewardParts { prefix: string; value: string; suffix: string; usd: number }

export const parseRewardParts = (comp: string | null | undefined): RewardParts | null => {
  if (!comp) return null;
  const s = comp.trim();
  const dm = s.match(/^\$\s?([\d,]+(?:\.\d+)?)\s?([KkMm])?/);
  if (dm) {
    let n = Number(dm[1].replace(/,/g, ''));
    if (!isFinite(n)) return null;
    const suf = dm[2]?.toUpperCase();
    if (suf === 'M') n *= 1_000_000;
    if (suf === 'K') n *= 1_000;
    return { prefix: '$', value: formatNumber(n), suffix: '', usd: n };
  }
  const cm = s.match(/^([\d,]+(?:\.\d+)?)\s+\$?([A-Za-z][A-Za-z0-9]{1,15})/);
  if (cm) {
    const n = Number(cm[1].replace(/,/g, ''));
    if (!isFinite(n)) return null;
    const sym = cm[2].toUpperCase();
    return { prefix: '', value: formatNumber(n), suffix: ` ${sym}`, usd: n * (USD_RANK[sym] ?? 0) };
  }
  return { prefix: '', value: s, suffix: '', usd: 0 };
};

// "18 hr ago" split so the number can be emphasised.
export const relativeParts = (iso: string, now = Date.now()): { n: string; unit: string } => {
  const min = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (min < 1) return { n: '', unit: 'just now' };
  if (min < 60) return { n: String(min), unit: 'min ago' };
  const hr = Math.floor(min / 60);
  if (hr < 24) return { n: String(hr), unit: 'hr ago' };
  const d = Math.floor(hr / 24);
  if (d < 30) return { n: String(d), unit: 'd ago' };
  return { n: String(Math.floor(d / 30)), unit: 'mo ago' };
};

// One read of the public feed drives the latest reward, the average, the range and the chat preview.
export const useHeroFeed = () =>
  useQuery({
    queryKey: ['home-hero-feed', BOUNTY_AVERAGE_WINDOW],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_public_tasks')
        .select('id, title, company_name, compensation, role_tags, created_at')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(BOUNTY_AVERAGE_WINDOW);
      if (error) throw error;
      const rows = data ?? [];

      const stats = averageBountyUsd(rows.map((r) => r.compensation));

      // Newest batch = rows sharing the newest sync time; show its biggest reward.
      const withComp = rows.filter((r) => r.compensation);
      const newest = withComp[0]?.created_at ?? null;
      let latest: RewardParts | null = null;
      let fallback: RewardParts | null = null;
      for (const row of withComp.filter((r) => r.created_at === newest)) {
        const v = parseRewardParts(row.compensation);
        if (!v) continue;
        if (!fallback) fallback = v;
        if (v.usd > 0 && (!latest || v.usd > latest.usd)) latest = v;
      }

      const bounties: HeroBounty[] = rows
        .filter((r) => r.id && r.title)
        .map((r) => ({
          id: r.id as string,
          title: r.title as string,
          company: r.company_name ?? '',
          compensation: r.compensation,
          tags: r.role_tags ?? [],
          usd: bountyUsdValue(r.compensation),
        }));

      return { stats, latest: latest ?? fallback, latestAt: newest, bounties };
    },
    refetchInterval: 5 * 60 * 1000,
    staleTime: 60 * 1000,
  });

export const usePlatformTotals = () =>
  useQuery({
    queryKey: ['home-hero-totals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_stats')
        .select('lifetime_bounties, lifetime_value_usd, updated_at')
        .eq('id', 'global')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    refetchInterval: 5 * 60 * 1000,
    staleTime: 60 * 1000,
  });
