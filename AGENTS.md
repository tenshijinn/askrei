# Project architecture

- Keep the public Diamond scanner's rolling-week allowance in `supabase/functions/_shared/diamonds/scan-quota.ts`, shared by the function, UI and tests, so the advertised limit matches enforcement.
- Store complete, validated live Diamond reports with original timestamps in device history; reopen without rescoring or consuming quota, and preserve case sensitivity for Solana addresses to avoid mixing wallets.
- Keep Diamond scanner presentation in `src/components/diamond/` and its semantic visual tokens in global CSS, leaving the existing wallet-scoring engine as the sole source of scores and evidence.- Keep bounty platform display names in `supabase/functions/_shared/bounty-platforms.ts`, shared by ingestion and UI; platform slugs stay raw in `role_tags` so existing filters and agent queries keep working.

- Keep the home page bounty calculations in `src/lib/bountyAverage.ts`, so the hero stats and tests share reward parsing; the hero's average and range use the latest 100 public-feed rows, read once in `src/components/joinrei/useHeroStats.ts` together with the chat preview's bounties so every hero figure comes from the same live data; retired hero cards go to `archive/`, not deleted.
- Scope home-page grain to `.home-page` in global CSS and paint it as a static background layer, so text, media, interactions and other routes remain unaffected.
- Scope the home page's first hero (`HomeParallaxHero`) styles under `.rh` in global CSS with its own `Inter Variable` font family, so the ported design cannot change fonts or elements on other sections and routes.
- Use HomeTypeTitle for home section headings and HomePill/home-pill for home badges, scoped to .home-page, so typing transitions reserve layout and pill styling stays consistent without affecting other routes.
- Scope shared title sizing and base color below the second home parallax to `.home-following-titles`, preserving inline highlight tokens and other pages' typography.
- Keep rotating heading endings in HomeTypeTitle's reveal sequence, reserving every phrase's layout and erasing only the ending, so the fixed title never retypes during rotations.
- Define the Diamond highlight token globally and reuse diamond-ice on home, so the score phrase matches the scanner without duplicating its color.
- Keep the home scroll-stage platform and backing logo layout in HomeBacking, with scoped global CSS and original logo assets, so changes stay isolated from other scroll stages and routes.
- Keep the /ask banner's drawing engine in `src/components/ask/reiSeasonsEngine.ts` (a near-verbatim port of the four-seasons artwork, type-checking off) and load it on demand from `AskReiAsciiHero`, so three.js stays out of the main bundle and the artwork can be re-synced from its source file; framing and render mode are the only intended edits (`VIEW_*`, `P.mode`).
