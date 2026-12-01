// Runs before `vite dev` and `vite build` (predev/prebuild hooks); writes public/sitemap.xml.

import { writeFileSync } from "fs"
import { resolve } from "path"

const BASE_URL = "https://rei.chat"

interface SitemapEntry {
  path: string
  lastmod?: string
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never"
  priority?: string
}

const entries: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/ask", changefreq: "weekly", priority: "0.9" },
  { path: "/earn", changefreq: "daily", priority: "0.9" },
  { path: "/rei", changefreq: "weekly", priority: "0.8" },
  { path: "/agents", changefreq: "monthly", priority: "0.7" },
  { path: "/joinrei", changefreq: "monthly", priority: "0.6" },
  { path: "/articles", changefreq: "weekly", priority: "0.7" },
  { path: "/articles/how-projects-can-avoid-bots-in-bounty-campaigns", lastmod: "2026-12-01", changefreq: "monthly", priority: "0.6" },
  { path: "/articles/can-ai-help-you-find-crypto-bounties", lastmod: "2026-12-01", changefreq: "monthly", priority: "0.6" },
  { path: "/articles/best-ai-chatbot-for-finding-crypto-opportunities", lastmod: "2026-12-01", changefreq: "monthly", priority: "0.6" },
  { path: "/articles/how-to-find-crypto-bounties-in-2026", lastmod: "2026-12-01", changefreq: "monthly", priority: "0.6" },
  { path: "/articles/refer-to-earn-with-rei-ai", changefreq: "monthly", priority: "0.6" },
  { path: "/articles/the-airdrop-that-held", changefreq: "monthly", priority: "0.6" },
  { path: "/articles/give-it-away-watch-it-leave", changefreq: "monthly", priority: "0.6" },

]

function generateSitemap(entries: SitemapEntry[]) {
  const urls = entries.map((e) =>
    [
      `  <url>`,
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
      e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
      e.priority ? `    <priority>${e.priority}</priority>` : null,
      `  </url>`,
    ]
      .filter(Boolean)
      .join("\n"),
  )

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
  ].join("\n")
}

writeFileSync(resolve("public/sitemap.xml"), generateSitemap(entries))
console.log(`sitemap.xml written (${entries.length} entries)`)
