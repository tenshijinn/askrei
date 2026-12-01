export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  category: string;
  excerpt: string;
  file: string;
  description: string;
  /** Optional featured image URL. When absent, a placeholder area is shown. */
  image?: string;
}

import referToEarnBanner from "@/assets/articles/refer-to-earn.png.asset.json";
import jupiterBanner from "@/assets/articles/jupiter-cac.png.asset.json";
import cryptoTasksBanner from "@/assets/articles/crypto-tasks-hero.jpg.asset.json";
import ansemBanner from "@/assets/articles/ansem.png.asset.json";
import bountyHunterBanner from "@/assets/articles/crypto-bounty-hunter.webp.asset.json";

export const blogPosts: BlogPost[] = [
  {
    slug: "how-to-find-crypto-bounties-in-2026",
    title: "How to Find Crypto Bounties in 2026 (and Spot the Fakes)",
    date: "Dec 2026",
    category: "Guides",
    excerpt:
      "Where to find crypto bounties, how to spot scams and whether the payout is worth your time — plus a simple first-week plan.",
    file: "/blog/find-crypto-bounties-2026.html",
    description:
      "Find crypto bounties in 2026 through quest platforms, Discord, X and aggregators. Vet programmes, compare rewards and spot the fakes before you start.",
    image: bountyHunterBanner.url,
  },
  {
    slug: "best-platforms-to-earn-crypto-for-tasks",
    title: "Best Platforms to Earn Crypto for Tasks in 2026",
    date: "Nov 2026",
    category: "Guides",
    excerpt:
      "Quest platforms, microtask sites and bounty aggregators compared on payout reliability, skill fit and legitimacy — plus scam and tax checks.",
    file: "/blog/best-crypto-task-platforms.html",
    description:
      "Compare Galxe, Zealy, TaskOn, QuestN, Layer3, Cointiply and more on payout reliability, skill fit and legitimacy, with scam-check and tax tips.",
    image: cryptoTasksBanner.url,
  },
  {
    slug: "refer-to-earn-with-rei-ai",
    title: "Refer-To-Earn with Rei AI for Crypto Bounties",
    date: "Sep 2026",
    category: "Announcement",
    excerpt:
      "Share your Rei referral link, earn points toward the monthly community pot, and take 50% commission when a project signs up and posts a bounty.",
    file: "/blog/refer-to-earn.html",
    description:
      "How Rei AI's refer-to-earn works: points for referred Rei's Diamond members, a monthly community pot leader board, and 50% commission on project packages.",
    image: referToEarnBanner.url,
  },
  {

    slug: "the-airdrop-that-held",
    title: "The Airdrop That Held — $ANSEM Case Study",
    date: "Aug 2026",
    category: "Onchain Research",
    excerpt:
      "Most airdrops bleed out the moment they land. $ANSEM held a ~$100M+ market cap while dropping tokens on repeat — by scoring wallets and rewarding the holders.",
    file: "/blog/ansem-case-study.html",
    description:
      "How $ANSEM used wallet scoring and staggered, recurring airdrops to hold a ~$100M+ market cap while still distributing tokens.",
    image: ansemBanner.url,
  },
  {
    slug: "give-it-away-watch-it-leave",
    title: "How Jupiter DEX Paid 40x Higher Than SaaS Average",
    date: "Aug 2026",
    category: "Onchain Research",
    excerpt:
      "Six DeFi projects, two ways to pay for growth. Token-funded airdrops bought an overnight holder base — then watched almost all of it sell and leave.",
    file: "/blog/holder-retention.html",
    description:
      "Six DeFi projects compared: token-funded airdrops versus cash-funded growth, and whether the original recipients actually stayed.",
    image: jupiterBanner.url,
  },
];


export const getPost = (slug?: string) => blogPosts.find((p) => p.slug === slug);
