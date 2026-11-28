# Technical SEO URL Checker — SEO Implementation Record

Status: development implementation; production release not approved.

## 1. Keyword basis

The following figures are reused from the Semrush matrix the site owner checked on 2026-11-28. They are not a new lookup.

| Keyword | US volume | KD | Decision |
| --- | ---: | ---: | --- |
| technical seo checker | 140 | 23 | Primary target |
| one page seo checker | 170 | 16 | Secondary |
| url seo checker | 110 | 0 | Secondary |
| seo on page check | 110 | 20 | Supporting |
| how to check on page seo | 90 | 19 | Supporting question |
| on page seo checker | 3,600 | 58 | Do not target as primary |
| technical seo audit tool | 1,000 | 64 | Do not target as primary |
| html seo checker | 90 | 87 | Do not target as primary |
| webpage seo checker | 30 | 74 | Low priority |
| seo url analyzer | 10 | — | Low priority |
| url analysis tool | 10 | — | Low priority |

Do not repeat these keyword lookups unless the owner asks for updated data or the research matrix changes.

## 2. Implemented on-page metadata

- Title: `Free Technical SEO Checker for One Page | MarketLatch`
- Meta description: `Inspect one page with a free technical SEO checker. Review 13 HTML signals, including titles, canonicals, robots, headings, links and JSON-LD syntax.`
- H1: `Technical SEO Checker for One Page`
- Hero copy begins with the exact primary phrase and accurately limits the promise to 13 source-level signals on one page.
- Open Graph title and description updated to match the page's actual purpose.
- Twitter title and description updated.

The description is 149 characters. Google may generate snippets from page content instead of using the meta description. No snippet appearance or CTR outcome is guaranteed.

## 3. Contextual internal links added

Links are placed in the relevant check descriptions rather than collected only in a footer list:

- Canonical check → https://marketlatch.com/alternate-page-with-proper-canonical-tag/
- Meta robots check → https://marketlatch.com/wordpress-robots-txt/
- JSON-LD syntax check → https://marketlatch.com/how-to-fix-structured-data-errors/
- Existing broader technical SEO guide → https://marketlatch.com/technical-seo-wordpress/

The existing related-resource link for the Tools We Use page is labelled accurately. The pre-launch GitHub technical SEO checklist link remains removed. The repository source link remains in the footer.

## 4. Important scope language

The tool checks source-level evidence only. Do not describe it as a full site audit, server-side crawler, Schema.org validator, Rich Results Test, Core Web Vitals checker, robots.txt tester, Google indexing verifier, or Google-selected canonical checker.

Do not infer that a present title, canonical, H1, alt attribute, or JSON-LD block is automatically high quality or ranking-ready.

## 5. Structured data implementation

The static cPanel page contains one JSON-LD `@graph` with four entity types:

| Entity | `@id` | Purpose |
| --- | --- | --- |
| Organization | `https://marketlatch.com/#organization` | Reuses Rank Math's site-level organization identifier |
| Person | `https://marketlatch.com/author/marketlatch/` | Reuses the WordPress/Rank Math author archive URL for Nadeem Alam |
| WebSite | `https://marketlatch.com/#website` | Reuses Rank Math's site identifier |
| WebPage | Production URL + `#webpage` | Describes this individual static tool page |

Verified WordPress identity inputs used:
- Website title: Market Latch
- Website URL: https://marketlatch.com/
- Support email: info@marketlatch.com
- WordPress author: Nadeem Alam
- Author profile URL returned by WordPress: https://marketlatch.com/author/marketlatch/
- Author About URL: https://marketlatch.com/about/
- Market Latch logo: https://marketlatch.com/wp-content/uploads/2026/07/cropped-marketlatch-digital-marketing-seo-agency-logo.webp (476 × 132)
- Author profile fields used for Person `sameAs`: About URL, Facebook, Twitter handle expanded using Rank Math's documented URL pattern, Instagram, Pinterest and LinkedIn profile.
- Organization founder → Person; Person worksFor → Organization.
- WebSite publisher → Organization; WebPage isPartOf → WebSite, author → Person, publisher → Organization.

Rank Math's public code confirms the `/#organization` and `/#website` IDs, its author schema's use of the author archive URL when author archives are enabled, and the profile fields used for author `sameAs`. The actual live MarketLatch JSON-LD response could not be retrieved through the available WordPress connector/public fetch in this session. Therefore this is aligned to the real WordPress profile fields and Rank Math conventions, but byte-for-byte equality with the live graph remains **pending post-upload raw-source comparison**. The exact Rank Math global Social Meta values for Organization-level `sameAs` were not exposed, so no guessed Organization social-profile list was added.

Deliberately omitted:
- `FAQPage`: the visible FAQs remain useful, but no Google FAQ rich-result promise is made.
- `SoftwareApplication`: not used to pursue Google app rich-result eligibility because no verified rating/review evidence was provided.
- `BreadcrumbList`: not added because the tool page does not currently show a visible breadcrumb trail.
- No invented reviews, aggregate ratings, download counts, awards or testimonials.

Google guidance:
- Title links: https://developers.google.com/search/docs/appearance/title-link
- Snippets: https://developers.google.com/search/docs/appearance/snippet
- Canonicals: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- Structured data policies: https://developers.google.com/search/docs/appearance/structured-data/sd-policies
- Crawlable links: https://developers.google.com/search/docs/crawling-indexing/links-crawlable
- Software app structured data: https://developers.google.com/search/docs/appearance/structured-data/software-app
- Rank Math entity guidance: https://rankmath.com/kb/author-schema-entity/

## 6. Production package and cPanel deployment

Owner-approved production URL:

`https://marketlatch.com/free-seo-tools/technical-seo-url-checker/`

Target cPanel directory:

`public_html/free-seo-tools/technical-seo-url-checker/`

The development branch keeps `noindex,follow` so the GitHub preview is not treated as a second indexable page. The cPanel package build converts only the production copy to `index,follow`, while retaining the approved production canonical and matching `og:url`.

A reproducible GitHub Actions workflow builds the production ZIP and validates:
- Canonical and Open Graph URL both match the production URL.
- Production robots meta is `index,follow`; preview source remains `noindex,follow`.
- One parseable JSON-LD graph with four expected entities and coherent `@id` references.
- 13 check cards and one H1 remain present.
- Primary keyword density remains within the site's requested 0.5–0.6% editorial target.
- All five CSS/JavaScript assets exist.
- The dedicated static-tools sitemap contains only the production tool URL.

The ZIP extracts into `public_html` and contains:
- `free-seo-tools/technical-seo-url-checker/index.html`
- `free-seo-tools/technical-seo-url-checker/assets/...`
- `free-seo-tools-sitemap.xml`

The separate sitemap is intended for standalone submission in Google Search Console. It does not replace or modify Rank Math's `sitemap_index.xml`. No `robots.txt` reference is added.

Upload instructions: `docs/CPANEL-UPLOAD-README.md`.

The package has been built and its GitHub Actions job completed successfully. It has **not** been uploaded to cPanel. No WordPress pages, Rank Math settings, sitemap index, robots.txt, .htaccess or production files were changed. After upload, inspect the live source to confirm the Organization, WebSite, author Person and WebPage IDs merge cleanly with the existing Rank Math graph.
