# Branded Client-Ready PDF Report — Implementation Plan

Date: 2026-11-28
Project: MarketLatch Free SEO Tools — Tool 01, Technical SEO URL Checker
Branch: `work/browser-rebuild-phase-1`
Status: Implemented; Chrome and Edge PDF output visually verified by the user. Extreme-length edge cases and screen-reader behavior remain open.

## Locked decision
Replace the current TXT export with a branded, client-ready report workflow. The report must be suitable for an SEO professional to share with a client and must support custom client and service-provider names.

## Report identity
- Client / business name: optional, user-entered for each report.
- Prepared by / service provider name: optional, user-entered for each report.
- MarketLatch remains identified as the tool publisher, not as the service provider unless the user enters MarketLatch as provider.
- Identity values are report-only, not saved persistently, transmitted or sent to a third party.
- Values must be inserted as text, never interpreted as HTML.

## Report contents
1. MarketLatch-branded report header and report title.
2. Client / business name and prepared-by / service-provider name.
3. Target page URL, generated date/time, analysis method and source size.
4. PASS, REVIEW, ISSUE and NOT CHECKED totals.
5. All 13 HTML inspection findings, each with status, observed evidence and explanation/recommended action.
6. Inspection limitations and explicit statement that this is source-level HTML inspection, not a full technical SEO audit.
7. MarketLatch attribution footer and tool/source identity.

## PDF generation method
- Use the browser's native print-to-PDF capability; no external service, backend, API, paid dependency or remote library.
- The report action opens the browser print dialog. The user selects **Save as PDF** in the browser's print destination. Do not describe this as a silent/direct file download.
- Provide a print-optimized layout, page margins, readable typography, branded navy/emerald accents, page-break handling and visible identity values.
- Keep report output accessible and responsive on screen.

## Accuracy and privacy requirements
- Preserve exact findings/statuses/evidence from the existing inspector.
- Never convert NOT CHECKED or unavailable evidence into ISSUE.
- No overall SEO score, ranking prediction, Google indexing claim, schema validity claim, or unsupported full-audit claim.
- Clearly identify the report as based on supplied HTML or readable live response HTML.
- Client/provider names remain in the browser session only and are not included in analytics or network requests.
- Use safe DOM text insertion; no `innerHTML` for user-controlled values.

## Export transition
- Replace the TXT export control with a PDF/print control after implementation.
- No TXT export retained in the initial branded-report version unless later explicitly requested.
- Validate long names, long URLs, long evidence, page breaks, empty identity fields, mobile print preview, Chrome and Edge.
- Verify report values and statuses against the on-screen result.

## Scope boundaries
- Single URL and existing 13 source-level HTML checks remain unchanged.
- No crawling, server-side fetch, CORS proxy, backend, paid API, WordPress deployment or production changes.
- Do not merge to `main`, change GitHub Pages production source, or deploy to cPanel without separate explicit approval.

## Acceptance criteria
- [ ] Client and provider fields appear after an inspection and are editable before printing.
- [ ] The PDF report includes both names when supplied and handles blank values gracefully.
- [ ] All 13 findings, exact statuses, evidence, explanations and limitations are present.
- [ ] Report clearly states inspection method, target URL, timestamp and source size.
- [ ] Print output is branded, readable, paginated and free of tool UI controls.
- [x] User confirmed Chrome and Edge Save as PDF output works and produces the same results.
- [x] Long client/provider names do not visibly clip or overlap in the supplied PDF. Very long URLs and unusually long evidence strings remain unverified.
- [ ] No external network dependency is added.
- [x] QA record updated; production remains untouched.


## Browser QA outcome — 2026-11-28

The user supplied two exported PDFs. Visual review confirmed the report contents, all 13 findings, three-page A4 pagination, limitations and attribution. The second PDF used long custom client/provider names; both wrapped within their identity fields without visible clipping, overlap or layout distortion. The user additionally confirmed the same PDF workflow and results in Google Chrome and Microsoft Edge.

Remaining unverified: blank identity fields in an exported PDF, extreme-length URLs/evidence, and screen-reader behavior. Do not describe these as passed.
