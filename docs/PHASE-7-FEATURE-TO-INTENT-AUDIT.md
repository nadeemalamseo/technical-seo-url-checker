# Phase 7 — Feature-to-Intent Audit

Date: 2026-11-28  
Project: MarketLatch Free SEO Tools — Tool 01, Technical SEO URL Checker  
Branch: `work/browser-rebuild-phase-1`  
Audit basis: Current development-branch source files (`html-inspector.js`, `live-checker.js`, `app.js`, `index.html`) and the previously supplied Semrush screenshots. This is a source-code and product-fit review, not a fresh live-site crawl or fresh Semrush measurement.

## Executive conclusion

The product is accurately described as a **single-page, browser-based HTML source inspector with a live-response attempt and a local HTML fallback**. It is not a full technical SEO crawler or full on-page SEO audit.

The 13 core checks cover useful page-source signals. Their value is strongest when the product emphasizes evidence, cautious interpretation, and clear limitations rather than a score or check-count competition.

**Do not lock the primary keyword, H1, SEO title, meta description or final URL from this audit alone.** The keyword shortlist remains provisional pending the final SERP and page-fit decision.

## Scope and product behavior confirmed in code

- Single HTTP/HTTPS URL input; no bulk upload or site crawl.
- Browser fetch uses CORS mode, omits credentials, does not follow redirects, and has a 15-second default timeout (configurable internally between 1 and 30 seconds).
- Live HTML response bodies are capped at 2 MiB. Readable, non-truncated HTML is passed to the local inspector.
- The local inspector accepts pasted or uploaded HTML up to 2 MiB and parses it with DOMParser.
- Supplied HTML is not sent to a server; scripts are not executed by this inspection workflow and common remote-resource references are neutralized before parsing.
- The tool does not verify HTTP headers comprehensively, robots.txt, JavaScript-rendered DOM, Google-selected canonical, indexing or rankings.
- The PDF is a browser-native print-to-PDF report; it is not a server-generated PDF.

## Feature-by-feature audit

| # | Check | What the current code actually detects | User intent it can serve | What it does not establish | Product-fit / wording recommendation |
|---:|---|---|---|---|---|
| 1 | Page title | Finds the first `title` element, trims its text, counts characters; empty/missing = ISSUE, over 60 = REVIEW, otherwise PASS. | Check whether the supplied source has a title and inspect its wording/length. | Uniqueness across a site, pixel-width display, Google title-link selection, relevance or ranking impact. | Keep. Describe the length threshold as a heuristic, not a Google limit. Consider showing the title text as evidence (already done). |
| 2 | Meta description | Finds the first `meta[name=description]` content, checks non-empty text and character count; over 160 = REVIEW. | Check whether a description exists and inspect its wording/length. | Whether Google will use it, uniqueness, SERP display width, or ranking improvement. | Keep. Explicitly state that search engines may generate a different snippet and 160 characters is not a fixed limit. |
| 3 | H1 heading | Counts H1 elements and non-empty text. Missing/all-empty = ISSUE; multiple H1 = REVIEW; one non-empty H1 = PASS. | Find whether a main heading exists and whether it contains text. | Whether heading is visible, semantically appropriate, unique, or aligned to search intent. | Keep. Multiple H1 must remain REVIEW, not an automatic SEO penalty. |
| 4 | HTML language | Checks whether the root `html` element has a non-empty `lang` attribute. | Identify missing language declaration. | Whether the language tag is valid or matches the actual page language. | Keep. PASS should mean “attribute present”, not “language correctness verified”. |
| 5 | Viewport meta | Checks for a non-empty `meta[name=viewport]` content value. | Identify absence of a common mobile viewport declaration. | Actual responsive layout, mobile usability, or whether the viewport value is correctly configured. | Keep. Consider a later improvement to distinguish present-but-suspicious values from valid declarations. |
| 6 | Character encoding | Checks for a non-empty `meta[charset]` or a charset token in a content-type meta element. | Identify whether source includes a character-encoding declaration. | Actual HTTP response encoding or whether declaration placement/encoding is valid in context. | Keep. The existing caveat that HTTP response encoding cannot be confirmed is essential. |
| 7 | Canonical link | Counts canonical link elements and checks for an href. None = REVIEW; multiple = ISSUE; one = PASS. If a page URL is supplied and a non-empty canonical exists, it additionally tries to resolve it as HTTP(S). | Find canonical declarations and identify missing/multiple declarations. | Whether the canonical is correct, crawlable, indexable, consistent, or selected by Google. | Keep, but clarify the conditional extra syntax check and the fact that canonical selection is not verified. |
| 8 | Meta robots directives | Reads meta robots and googlebot directives; flags a detected `noindex` token as ISSUE; other present directives = PASS; none = REVIEW. | Detect a source-level noindex instruction. | HTTP `X-Robots-Tag`, robots.txt, crawler access, or final indexing state. | Keep, but code review found that `none` is not currently detected. Since `none` means noindex and nofollow, add a test and handle it before treating this check as complete. A `nofollow`-only directive is currently PASS; its meaning should be displayed clearly. |
| 9 | Image alt attributes | Counts `img` elements and detects elements without an `alt` attribute. No images = NOT CHECKED; missing attribute = ISSUE; all have attribute = PASS. | Find missing alt attributes in source images. | Alt-text quality, whether image is informative/decorative, CSS background images, lazy-loaded/rendered images, or accessibility quality. | Keep. The explanation correctly says empty alt can be appropriate for decorative images. PASS only means the attribute exists. |
| 10 | Heading outline | Counts H1–H6 elements in source order and reports jumps where a level increases by more than one. No headings = NOT CHECKED; jumps = REVIEW; otherwise PASS. | Understand heading-level distribution and find skipped levels. | Visual hierarchy, hidden content, heading meaning, or a guaranteed SEO issue. | Keep. Current caution that level jumps are not automatically SEO errors is correct. |
| 11 | Links in supplied HTML | Counts `a[href]` anchors. If a page URL is provided, classifies resolvable HTTP(S) links as same-origin/external/unclassified. Any anchor = PASS; none = REVIEW. | Confirm anchors exist and optionally see source-level origin counts. | Destination status, broken links, crawlability, anchor-text quality, rel attributes, redirects or link equity. | Keep, but consider changing PASS label/explanation to “Links detected” so users do not mistake presence for link quality or validation. |
| 12 | Open Graph basics | Checks non-empty `og:title` and `og:description` only. Both = PASS; one or both missing = REVIEW. | Quick check for two common social-sharing metadata fields. | Full Open Graph completeness, image preview, platform rendering or social share quality. | Keep. The existing wording “basics” and “this check looks only for…” is appropriately narrow. |
| 13 | JSON-LD syntax | Finds script blocks with type application/ld+json and runs JSON.parse. None = REVIEW; invalid JSON = ISSUE; all parse = PASS. | Find malformed JSON syntax in JSON-LD blocks. | Schema.org validity, vocabulary/property correctness, Google rich-result eligibility, required fields or actual rich-result display. | Keep. Preserve the explicit disclaimer that JSON parsing is not structured-data validation. |

## Important code-level findings

### A. Conditional finding-count mismatch

The inspector has 13 standard findings, but when a canonical URL exists and a page URL is supplied, it can append an additional finding named **Canonical URL syntax** if URL resolution fails. The UI and report describe the output as “13 checks” / “13 source-level checks”, so this can become 14 findings in that case.

Decision needed before release:
- Either define the feature as 13 core checks plus a conditional canonical syntax sub-check and label the count accordingly; or
- Fold canonical syntax into the canonical finding so the number of findings remains 13.

Recommendation: fold the syntax outcome into the existing Canonical link finding, preserving the 13-check product promise and avoiding inconsistent summary counts. Do not change until the user approves the implementation phase.

### B. Meta robots token coverage

Current code explicitly detects `noindex`, but does not detect the `none` directive. This is a genuine coverage gap because `none` expresses noindex and nofollow. Add a fixture for `content="none"` and combined/case-varied directives before marking this check fully robust.

### C. PASS semantics must remain narrow

Some PASS states mean only that an element or attribute exists:
- HTML language attribute exists.
- Viewport declaration exists.
- Charset declaration exists.
- One canonical link exists.
- All `img` elements have an alt attribute.
- At least one anchor link exists.
- JSON-LD parses as JSON.

They do not certify quality, correctness, crawlability, accessibility, schema validity or SEO success. Keep the report's evidence and assessment text adjacent to every status.

### D. Live fetch is not a crawler

The live mode is a browser fetch attempt subject to CORS, network, DNS, TLS and readable-response constraints. Redirects are intentionally not followed. The product should not promise that it can inspect every URL. A failed browser fetch is not an SEO failure.

### E. Sanitization and local inspection

The source is passed through a neutralization step before DOM parsing. Common remote-resource attributes and selected elements are removed; scripts are not executed by DOMParser. The marketing claim should remain “processed locally in your browser” and should not be broadened into an unqualified security certification.

## Search-intent fit

Previously supplied Semrush screenshot values (US database; historical screenshot context, not freshly verified):

| Candidate keyword | US volume | KD | Fit assessment |
|---|---:|---:|---|
| `one page seo checker` | 170 | 16 | Best semantic fit among the current shortlist: single-page focus aligns with product scope, but the phrase may imply broader on-page analysis than the 13 source checks. |
| `url seo checker` | 110 | 0 | Strong product-name fit, but broad/ambiguous SERP expectations need careful qualification. |
| `seo on page check` | 110 | 20 | Relevant query language, but less natural as the product's primary name. |
| `technical seo checker` | 140 | 23 | More expansive technical expectations than the current product supports. |
| `technical seo audit tool` | 1,000 | 64 | Do not target as primary: scope and competition mismatch. |
| `on page seo checker` | 3,600 | 58 | Broad and competitive; do not choose solely for volume. |
| `html seo checker` | 90 | 87 | Very relevant wording but high reported difficulty. |

These values must not be represented as fresh Semrush data. The final primary keyword remains unlocked.

## Product positioning recommendation (provisional)

Use a descriptive positioning concept rather than an overclaim:

**A focused, browser-based checker for inspecting the HTML of one URL, with local HTML analysis as a fallback.**

Potential supporting messages:
- Inspect 13 core source-level areas.
- See the evidence behind each finding.
- Continue with pasted or uploaded HTML when browser access is blocked.
- Export a client-ready branded PDF.
- Understand exactly what was and was not checked.

Do not claim:
- Full technical SEO audit or website crawl.
- Guaranteed indexability, rankings or Google visibility.
- Full JavaScript-rendered inspection.
- Full schema validation.
- Broken-link testing.
- Complete accessibility audit.
- Unique or industry-first features without comparative evidence.

## Landing-page content implications

The eventual landing page should:
1. Put the tool interface near the top.
2. Explain one-URL scope before implying broad audit coverage.
3. List the 13 core checks with short, accurate descriptions.
4. Explain PASS / REVIEW / ISSUE / NOT CHECKED with examples.
5. Explain live URL attempt versus local HTML paste/upload.
6. Show an actual example report and branded PDF workflow.
7. Explain privacy and source handling precisely.
8. Put limitations in a visible, understandable section.
9. Link to relevant MarketLatch educational pages without duplicating their intent.
10. Include FAQs that answer real product limitations, not invented capabilities.

## Existing MarketLatch intent boundaries to preserve

Based on the previously audited page inventory:
- `/free-seo-audit/`: free SEO audit service intent.
- `/tools/`: general tools directory intent.
- `/product/seo-audit-template/`: audit template/checklist intent.
- `/seo-report-template/`: reporting template/example intent.
- `/faq-schema-generator/`: FAQ schema generation intent.
- `/alternate-page-with-proper-canonical-tag/`: canonical troubleshooting intent.
- `/how-to-fix-structured-data-errors/`: structured-data error education intent.

The new tool page should own a focused single-page HTML inspection intent rather than compete as another general SEO audit service or template page. This boundary is based on the previously recorded page inventory, not a new crawl of the live site.

## Proposed issue priority

| Priority | Finding | Why it matters |
|---|---|---|
| P1 | 13-versus-14 conditional finding count | **Implemented:** canonical syntax is now folded into the existing canonical finding. |
| P1 | Missing `none` token in robots detection | **Implemented:** `none` and `noindex` are detected at comma/whitespace token boundaries. |
| P2 | PASS semantics for presence-only checks | Prevents users from over-interpreting PASS as quality validation. |
| P2 | Link check wording | Avoid implying that links were tested or validated. |
| P3 | Viewport/charset value quality | Could later distinguish merely present from suspicious declarations. |

## Phase 7 P1 remediation — approved and implemented

The user approved both P1 fixes, with tests, on the development branch only.

- Canonical syntax is folded into the existing `canonical` finding. Invalid/non-HTTP(S) canonical URLs set that finding to ISSUE and append evidence/explanation. The inspector no longer emits a separate `canonical-url` finding, preserving the 13-finding count.
- Robots meta detection treats `noindex` and `none` as ISSUE tokens, case-insensitively and at comma/whitespace boundaries. The explanation notes that `none` means noindex and nofollow.
- Browser regression suite added at `tests/phase-7-regression-tests.html`.
- QA tracking appended to `tests/PHASE-5-QA-RECORD.md`.

**Implementation is committed; browser QA is pending.** The regression page must be run in a real browser, then the application fixture and branded PDF should be checked before these changes are marked fully passed.

## Next phase

Before SEO title/H1/URL lock:
1. Run the Phase 7 browser regression page and verify all cases pass.
2. Re-run the standard 972-byte baseline HTML fixture and confirm exactly 13 findings.
3. Confirm valid, invalid and duplicate canonical cases, plus robots `none` and `noindex`.
4. Reconfirm user-facing wording for presence-only checks.
5. Complete final SERP comparison for shortlisted keyword candidates.
6. Only then lock the primary/supporting keyword set and write landing-page SEO elements.

## Change control

The P1 fixes, regression test page and QA documentation were committed only to `work/browser-rebuild-phase-1`. No merge, deployment, WordPress, sitemap, cPanel or `main` branch change was performed.


## Phase 7 — PASS semantics and link-check wording refinement

The user approved moving to the wording and interpretation review after the P1 regression suite passed 9/9 in Chrome.

### Copy changes committed
- The status legend now says **PASS · check met** instead of **PASS · verified**. This avoids implying that every PASS certifies overall quality, correctness, crawlability or SEO performance.
- HTML language PASS now explicitly means a non-empty `lang` attribute exists; language-code validity and content-language match are not verified.
- Viewport PASS now explicitly means a non-empty viewport declaration exists; its settings and actual responsive layout are not validated.
- Character encoding PASS now explicitly means a declaration exists in HTML; actual response encoding and declaration correctness are not verified.
- Canonical PASS now describes one canonical declaration with href; search-engine acceptance/selection remains outside scope.
- Image alt PASS now explicitly means the attribute exists; text quality and usefulness require human review.
- Link evidence now says anchor links with href were detected.
- Link assessment now explicitly says destination status codes, redirects, crawlability and anchor-text quality were not tested.

### Scope decision
PASS remains a valid status where the defined check condition is met. We are not changing the four status categories or their underlying meaning; we are making the condition being passed more explicit.

### Verification still required
- [ ] Open the latest development preview and confirm the legend reads “PASS · check met”.
- [ ] Run the Standots URL again and confirm the revised language, viewport, charset, canonical, image-alt and link explanations display correctly.
- [ ] Confirm the branded PDF contains the same revised wording.
- [ ] Re-run the Phase 7 regression page after these copy changes (logic was not intended to change).
- [ ] Check Chrome and Edge visual output for text wrapping and report pagination.

These copy changes are committed on the development branch only. No `main` or production changes.
