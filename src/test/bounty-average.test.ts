import { describe, expect, it } from 'vitest';
import { averageBountyUsd, bountyUsdValue, formatAverageUsd, formatBountyRangeUsd, highestBountyUsd } from '@/lib/bountyAverage';

describe('average bounty size', () => {
  it('compacts the 100,000–130,000 range to lowercase k amounts', () => {
    expect(`${formatBountyRangeUsd(100_000)}–${formatBountyRangeUsd(130_000)}`).toBe('$100k–$130k');
  });

  it('compacts 100,000,000 to 100m', () => {
    expect(formatBountyRangeUsd(100_000_000)).toBe('$100m');
  });

  it('preserves sub-dollar minimums and shortens thousands', () => {
    expect(formatBountyRangeUsd(0.99)).toBe('$0.99');
    expect(formatBountyRangeUsd(13_000)).toBe('$13k');
  });

  it('counts dollar and stablecoin rewards at face value', () => {
    expect(bountyUsdValue('1,250 USDT')).toBe(1250);
    expect(bountyUsdValue('7.1 USD')).toBe(7.1);
    expect(bountyUsdValue('$1.5K')).toBe(1500);
  });

  it('skips points, quests and unpegged tokens instead of counting them as $0', () => {
    expect(bountyUsdValue(null)).toBeNull();
    expect(bountyUsdValue('10,000 ORDER')).toBeNull();
    expect(bountyUsdValue('500 XUSD')).toBeNull();
    expect(averageBountyUsd(['100 USDC', null, '300 NOS', '50 USDT'])).toEqual({
      average: 75,
      priced: 2,
      total: 4,
      highest: 100,
      lowest: 50,
    });
  });

  it('only looks at the latest 100 bounties', () => {
    const rows = [...Array(100).fill('10 USDC'), '13,000 USDC'];
    expect(averageBountyUsd(rows)).toEqual({ average: 10, priced: 100, total: 100, highest: 10, lowest: 10 });
  });

  it('uses every available 30-day reward for the highest, beyond the average sample', () => {
    expect(highestBountyUsd([...Array(100).fill('10 USDC'), '13,000 USDC', '100,000 ORDER'])).toBe(13000);
    expect(highestBountyUsd([null, '300 NOS'])).toBeNull();
  });

  it('has no average when nothing is priced', () => {
    expect(averageBountyUsd([null, '300 NOS']).average).toBeNull();
    expect(formatAverageUsd(183.4)).toBe('$183');
    expect(formatAverageUsd(13000)).toBe('$13,000');
    expect(formatAverageUsd(0.5)).toBe('$0.50');
  });
});
