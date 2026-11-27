# Phase 5 — Functional QA Record

Date: 2026-11-28  
Branch: `work/browser-rebuild-phase-1`  
Scope: Tool 01 — Technical SEO URL Checker  
Production: `main` was not modified or deployed.

## Automated checks completed

### Source and integration
- [x] All three JavaScript files pass syntax compilation.
- [x] HTML loads `live-checker.js`, `html-inspector.js`, then `app.js` in the required order.
- [x] Required form, results, status-count and file-picker IDs are present.
- [x] HTML file picker is associated with its help text.
- [x] File picker has a visible keyboard-focus treatment.
- [x] Findings are rendered with text nodes / `textContent`; no `innerHTML` use.
- [x] TXT export is the only report export implementation.

### Local HTML inspection engine
- [x] Mocked DOMParser fixture returns the expected findings for a well-formed example.
- [x] Missing title and H1 are classified as ISSUE.
- [x] A meta robots `noindex` directive is classified as ISSUE.
- [x] Missing image alt attributes are classified as ISSUE; an empty alt attribute is accepted as present.
- [x] Heading-level jumps are classified as REVIEW, not as an automatic ranking penalty.
- [x] Invalid JSON-LD JSON is classified as ISSUE; valid JSON parses.
- [x] Canonical link presence is detected.
- [x] Non-HTTP(S) canonical URL schemes are rejected when a page URL is supplied.
- [x] Same-origin, external and non-HTTP(S) links are separately counted in the test fixture.
- [x] Empty source, plain text and source over 2 MiB are rejected.
- [x] Source over the limit is rejected before parsing.

### Resource-safety checks
- [x] External `src`, `srcset`, `poster`, `srcdoc`, `data`, `background`, form action, ping, manifest and related resource/action attributes are removed.
- [x] Stylesheet and non-canonical link elements are removed.
- [x] Only a reduced canonical link element is retained.
- [x] Style blocks, including an unclosed style block, are removed before parsing.
- [x] Frame, object, embed, applet and portal elements are removed or neutralized.
- [x] Test fixture confirmed no external test-domain references remained in sanitized HTML.
- [x] Inspector has no fetch or XMLHttpRequest code and does not transmit source.

### Live checker preservation
- [x] Manual redirect handling remains enabled.
- [x] Browser-readable, complete HTML responses are passed to the local inspector.
- [x] Truncated/unreadable HTML continues to trigger the fallback path.
- [x] No proxy or backend was introduced.

## Not yet verified in a real browser

These require an actual browser session and must not be represented as passed:
- [ ] Paste HTML end-to-end in the rendered interface.
- [ ] Upload an HTML file end-to-end, including browser-specific MIME behavior.
- [ ] Confirm downloaded TXT file opens correctly and contains the expected report.
- [ ] Verify mobile layout at real viewport sizes.
- [ ] Verify keyboard navigation and screen-reader announcements.
- [ ] Test live requests against real CORS-enabled, CORS-blocked, redirecting, non-HTML and error-response sites.
- [ ] Confirm behavior across at least two browser engines.

## Current QA conclusion

**Code-level QA: passed for the checks listed above.**  
**Real-browser QA: pending.**  
**CI: no status checks were returned for the inspected development commits; CI is not claimed as passed.**

No merge, publication or deployment was performed. The `main` branch remains the production source.
