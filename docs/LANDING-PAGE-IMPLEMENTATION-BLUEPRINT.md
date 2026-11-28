# Technical SEO URL Checker — Landing Page & cPanel Architecture Blueprint

Date: 2026-11-28
Repository: `nadeemalamseo/technical-seo-url-checker`
Working branch: `work/browser-rebuild-phase-1`
Production branch: `main`
Status: Planning baseline — no production deployment authorized

## 1. Purpose

Turn the completed browser-based Technical SEO URL Checker into a useful, search-discoverable MarketLatch free tool experience without changing the agreed product scope or misleading visitors about what the checker verifies.

The landing page and the checker should work together: visitors can understand the scope quickly, use the tool near the top of the page, inspect evidence, understand limitations, and learn how to address findings.

## 2. Locked deployment architecture

- The browser app is a self-contained static HTML/CSS/JavaScript application.
- Target directory: `public_html/free-seo-tools/technical-seo-url-checker/`.
- Target public URL: `https://marketlatch.com/free-seo-tools/technical-seo-url-checker/`.
- WordPress remains the main content and service platform.
- Rank Math remains responsible for the existing WordPress sitemap system.
- Static tools receive a separate, independently maintained sitemap.
- The static application must not require WordPress runtime, a WordPress plugin, PHP, a database, a backend, a paid API, a proxy or additional hosting.
- GitHub repository remains the source/history and development preview environment.
- All implementation work stays on `work/browser-rebuild-phase-1` until separately approved.
- No merge to `main`, cPanel upload, production publish, WordPress edit, robots.txt edit, .htaccess edit, or sitemap edit is authorized by this plan.

The agreed “plugin-like” description means a self-contained tool folder directly under cPanel `public_html`; it is not a WordPress plugin.

## 3. Existing application baseline (source-inspected)

The current development-branch `index.html` already contains:
- MarketLatch header and branded hero.
- Live URL check form.
- HTML paste/upload fallback with beginner instructions.
- Results summary and four status counts.
- Limitations and privacy explanations.
- Footer attribution and GitHub source link.

The CSS already uses the approved light theme and MarketLatch palette:
- Navy: `#0B1F3A`
- Secondary navy: `#0F2747`
- Emerald: `#18C37E`
- Cyan: `#4FD8FF)

The existing HTML uses relative asset paths (`assets/css/styles.css`, `assets/js/...`), which is compatible in principle with the proposed nested cPanel directory. This must still be tested from the exact nested production URL before release.

The current page is a tool interface with a short hero and limitations panel, not yet a complete explanatory landing page.

## 4. Product scope — do not expand during landing-page work

The product remains a one-page, source-level diagnostic:
- One HTTP/HTTPS URL per live-check attempt.
- Live browser fetch is subject to CORS, network, DNS, TLS and browser-readable response constraints.
- Redirects are not automatically followed.
- Pasted/uploaded HTML is processed locally in the browser.
- Maximum HTML source size: 2 MiB.
- Exactly 13 core HTML-source findings.
- Statuses: PASS, REVIEW, ISSUE, NOT CHECKED.
- Branded browser-native print-to-PDF report.
- No overall SEO score or ranking prediction.

The 13 checks:
1. Page title
2. Meta description
3. H1
4. HTML language
5. Viewport meta
6. Character encoding
7. Canonical link
8. Meta robots directives
9. Image alt attributes
10. Heading outline
11. Links in supplied HTML
12. Open Graph basics (og:title and og:description)
13. JSON-LD syntax

Do not describe this as a full technical SEO audit, crawler, website-wide audit, backlink checker, Core Web Vitals test, robots.txt validator, HTTP-header audit, JavaScript-rendered DOM audit, Google indexing checker, Google-selected canonical checker, Schema.org validator or rich-result eligibility test.

Interpretation must remain narrow:
- PASS means the defined check condition was met, not that the page is SEO-perfect or “verified”.
- REVIEW means human review or additional evidence is needed.
- ISSUE means the defined source-level issue was observed.
- NOT CHECKED means the check could not be assessed from available evidence.
- Presence of an alt attribute does not establish alt-text quality.
- JSON-LD parsing does not validate Schema.org vocabulary or Google eligibility.
- Link presence does not test destination status, redirects, crawlability, rel attributes or anchor quality.
- Canonical presence/syntax does not establish Google's selected canonical.
- Meta robots does not inspect robots.txt or X-Robots-Tag.
- HTML source does not establish the rendered DOM or server response headers.

## 5. Landing page information architecture

The page should be useful without forcing visitors to read a long article before using the tool.

### Section 1 — Header
- MarketLatch wordmark/text brand.
- Clear “Free SEO Tools” context and Tool 01 label.
- Avoid unnecessary navigation that pulls visitors away before use.

### Section 2 — Hero and immediate value
- One descriptive H1.
- Plain-language explanation of the single-page HTML/source scope.
- Concise statement that users can try a live URL or inspect page HTML locally.
- Primary action scrolls directly to the checker.
- Avoid claims such as “complete audit”, “instant full SEO score” or “guaranteed ranking improvements”.

### Section 3 — Tool interface
- Keep live URL and HTML fallback near the top.
- Preserve the existing IDs and JavaScript hooks unless implementation review proves a change is required.
- Do not insert marketing content between a form and its immediate status/results UI in a way that breaks accessibility or workflow.
- Make the live-vs-HTML choice understandable before submission.

### Section 4 — What the checker examines
- List all 13 checks with one accurate explanation each.
- Separate “what it checks” from “what it does not prove”.
- Avoid keyword-stuffed repetitive cards.

### Section 5 — How to use it
- Step 1: enter one URL and try the browser request.
- Step 2: if browser access is blocked, use View Page Source and paste/upload HTML.
- Step 3: review evidence and statuses.
- Step 4: export a branded PDF using the browser print dialog.

### Section 6 — Live URL versus HTML inspection
Explain that a browser CORS restriction is not evidence that the target page has an SEO issue. Explain which evidence is available in each mode and what is unavailable.

### Section 7 — Status meanings
Explain PASS / REVIEW / ISSUE / NOT CHECKED with simple examples. Do not imply that every PASS is a quality certification.

### Section 8 — How to interpret and fix common findings
Give actionable, concise explanations for title, description, H1, language, viewport, charset, canonical, robots, alt attributes, heading levels, links, Open Graph and JSON-LD syntax. Link to existing MarketLatch educational resources only where the target page is verified and contextually useful.

### Section 9 — Privacy and source handling
State exactly that pasted/uploaded HTML is processed locally in the browser after the user chooses analysis and is not uploaded by this tool. Do not turn this into a broad security certification or an unsupported privacy guarantee about browser/network behavior.

### Section 10 — Limitations
Make the product boundaries visible and readable. Do not hide material limitations in a collapsed FAQ only.

### Section 11 — FAQs
Answer actual product questions, for example:
- Is this a full website audit?
- Why might the live URL request fail?
- Does a failed live request mean the page has an SEO problem?
- Can I inspect HTML when the live request is blocked?
- Does the checker validate Schema.org?
- Does PASS mean Google will index the page?
- Does it crawl multiple URLs?
- Is the HTML sent to MarketLatch?
- How do I save the report as PDF?

### Section 12 — Related learning resources
Link to relevant MarketLatch guides that add value and do not duplicate the page's primary intent. Verify each destination before publishing.

### Section 13 — MarketLatch attribution and relevant next step
Keep the tool publisher identity clear. A restrained CTA may link to an appropriate technical SEO service or contact page, but must not interrupt the free tool's core task.

## 6. Positioning and search intent

Provisional positioning:
“A focused, browser-based checker for inspecting the HTML of one URL, with local HTML analysis as a fallback.”

Historical Semrush figures previously supplied by the user are not fresh metrics:
- `url seo checker`: 110 US volume, KD 0.
- `one page seo checker`: 170 US volume, KD 16.
- `technical seo checker`: 140 US volume, KD 23.
- `on page seo checker`: 3,600 US volume, KD 58.
- `technical seo audit tool`: 1,000 US volume, KD 64.

These values are historical screenshot evidence only. An attempted fresh OpenSEO keyword/SERP lookup could not run because the connected organization had insufficient credits. Therefore:
- Primary keyword is NOT LOCKED.
- Supporting keyword set is NOT LOCKED.
- SEO title and meta description are NOT LOCKED.
- Final H1 wording is NOT LOCKED.
- Do not claim the historical figures are current.
- Do not choose a high-volume phrase whose expected scope exceeds the actual product.

The WordPress inventory currently includes a published `/free-seo-audit/` page and `/tools/` page. The tool page must not be positioned as another general free SEO audit service or as the general tools directory. Its intended focus is single-page HTML/source inspection.

## 7. SEO, AEO and GEO quality requirements

- Put the tool and its purpose before long explanatory content.
- Use one clear H1 and a logical H2/H3 hierarchy.
- Provide concise answer-first explanations where they genuinely help visitors.
- Include original implementation detail and accurate examples from the actual tool.
- Keep paragraphs readable; avoid filler written to hit an arbitrary word count.
- Use descriptive internal links and descriptive URL structure.
- Ensure all key explanatory content is visible text, not image-only text.
- Do not add fake testimonials, reviews, ratings, usage counts, awards, or claims of industry-leading status.
- Do not promise ranking improvements, AI citations, rich results or indexing.
- No special AEO/GEO schema or keyword repetition should be treated as a ranking shortcut.

## 8. Structured data approach — proposed, not yet implemented

Structured data must describe visible, accurate page information. Candidate types to assess during implementation:
- Organization: only if it is not already correctly provided sitewide by the WordPress/Rank Math setup and duplication can be avoided.
- WebSite: likely already sitewide; verify before adding.
- WebPage: describe this actual tool page.
- BreadcrumbList: only if the visible breadcrumb hierarchy is implemented and accurate.
- SoftwareApplication: assess carefully; do not invent ratings, reviews, pricing claims or rich-result eligibility. A free tool can be described as free only if the user experience really is free. Do not add fake aggregateRating/review data.

Do not implement duplicate Organization/WebSite graphs until the rendered WordPress sitewide schema is inspected. Do not add FAQPage markup for the purpose of promising FAQ rich results. Visible FAQs may still be useful to visitors.

## 9. cPanel static package design

The production package should be self-contained inside:
`public_html/free-seo-tools/technical-seo-url-checker/`

Expected package shape (final file list to be confirmed against the branch):
- `index.html`
- `assets/css/styles.css`
- `assets/js/live-checker.js`
- `assets/js/html-inspector.js`
- `assets/js/app.js`
- Any required local images/icons only if genuinely used.
- A concise tool-specific README or support note only if it is useful to maintainers.

Technical requirements:
- Keep asset references relative so they resolve from the nested directory.
- Avoid root-relative paths such as `/assets/...` unless explicitly designed for this deployment.
- No external runtime dependency or CDN requirement.
- No PHP or WordPress bootstrap.
- Verify trailing-slash behavior, MIME types, cache behavior and direct nested-path loading.
- Verify that the package does not depend on GitHub Pages path assumptions.
- Verify no accidental references to the GitHub Pages canonical remain in the production HTML.
- Verify production canonical, Open Graph URL and sitemap URL use the agreed MarketLatch production URL only after release configuration is approved.
- Keep preview metadata separate from production metadata.

## 10. Dedicated static-tools sitemap strategy

Locked principle:
- Static tools use a separate sitemap.
- Rank Math's existing sitemap system remains untouched.
- Do not replace or rewrite `/sitemap_index.xml`.
- Do not blindly edit Rank Math generated files.

Not yet specified or approved:
- Exact static sitemap filename.
- Exact sitemap directory/path.
- Whether/how it is referenced by the Rank Math sitemap index.
- Whether it is referenced in robots.txt.
- Exact cPanel generation/update workflow.

These are technical design decisions for a later read-only hosting/sitemap inspection and explicit review. The dedicated sitemap must contain only canonical, production static-tool URLs that return indexable 200 responses. Preview URLs must not appear. Remove retired tool URLs when appropriate. No sitemap or robots.txt file is to be changed as part of this blueprint.

## 11. QA plan before release

### Content and product accuracy
- Confirm all 13 check descriptions match the implementation.
- Confirm all limitations are visible and accurate.
- Confirm no full-audit, ranking, indexing, schema-validation or CORS-bypass claims.
- Verify all internal links.

### Browser and layout
- Desktop and mobile responsive layout.
- Keyboard navigation and visible focus.
- Screen-reader practical check; do not claim WCAG certification without a full audit.
- Reduced-motion support.
- No layout shift caused by late-loading fonts/images.
- No external asset dependency.

### Tool regression
- Re-run the two established browser regression suites.
- Preserve the 28/28 recorded baseline and add tests for any changed behavior.
- Verify all existing URL, paste, upload, clear/reset, status and PDF workflows after landing-page integration.
- Verify exactly 13 findings remain.
- Confirm print/PDF output excludes landing-page sections and includes all report content.

### cPanel staging validation
- Upload only to a staging/test directory first if available.
- Test the exact nested path and trailing slash.
- Check every asset request, console errors, source handling and PDF output.
- Verify canonical/OG metadata and HTTP status.
- Verify no conflict with WordPress rewrites or existing directories.
- No production upload until the user separately approves.

### Indexing and sitemap validation
- Confirm canonical target and robots behavior.
- Confirm static sitemap returns valid XML and contains only production canonical URLs.
- Confirm Rank Math sitemap remains unchanged.
- Confirm sitemap discovery strategy only after inspection and approval.
- Submit/update sitemap in Search Console only after release approval.

## 12. Current verified blockers and unknowns

- Fresh OpenSEO keyword/SERP research is blocked by insufficient organization credits.
- The public WordPress page inventory confirms `/free-seo-audit/` and `/tools/`, but detailed page content and current rendered metadata were not retrieved in this audit.
- Direct web fetches of the live sitemap and robots.txt were unavailable in the research tool; their contents and current behavior remain unverified.
- The exact cPanel directory state, existing folder conflicts, .htaccess behavior and MIME/cache configuration have not been inspected.
- GitHub Pages configuration and the currently published preview commit have not been verified in this pass.
- The exact sitemap filename/path/integration remain intentionally undecided.

## 13. Execution sequence

1. Complete landing-page content and interface blueprint.
2. Verify current rendered WordPress pages and sitewide schema through available read-only access.
3. Inspect GitHub Pages configuration and preview isolation.
4. Resolve keyword strategy when fresh keyword/SERP data is available; until then, retain a descriptive working title without claiming a locked primary keyword.
5. Implement landing-page sections on the development branch only, preserving existing tool selectors and workflows.
6. Run content, code, regression, responsive, keyboard, print and privacy checks.
7. Inspect cPanel and sitemap architecture read-only; prepare a separate deployment/sitemap plan.
8. Present the complete preview and QA evidence.
9. Obtain explicit approval before any merge, production upload, WordPress, robots.txt, .htaccess or sitemap action.

## 14. Change control

This document is a planning artifact committed only to `work/browser-rebuild-phase-1`. It does not change the application, WordPress, Rank Math, cPanel, sitemap, robots.txt, .htaccess, GitHub Pages settings or `main`. It is not production deployment authorization.
