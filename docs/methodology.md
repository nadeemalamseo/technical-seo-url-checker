# Methodology

## Purpose

Technical SEO URL Checker inspects observable evidence returned by one HTTP GET request and, when the response is HTML, selected elements from the response body. It is intentionally narrower than a crawler or search-engine diagnostic platform.

## Evidence model

### HTTP layer

The checker records:

- final HTTP status and reason
- final URL
- redirect count and redirect sequence
- response Content-Type
- response-body bytes read
- final URL scheme
- whether an HTTP request ended on HTTPS

A successful HTTP response is not the same as search-engine indexing.

### HTML layer

For HTML responses, the checker extracts:

- `<title>`
- `<meta name="description">`
- `<meta name="robots">`
- `<link rel="canonical">`
- `X-Robots-Tag` response directives

The robots checks in this tool concern page-level meta directives and the HTTP response header. The tool does **not** fetch or evaluate the site's `robots.txt` file.

Relative canonical URLs are resolved against the final response URL.

### Comparison rules

Canonical comparison normalizes:

- scheme and hostname case
- default HTTP/HTTPS ports
- empty paths to `/`
- URL fragments are removed for comparison
- IPv6 literals retain their required brackets

Query strings and non-default ports remain significant. URLs containing embedded username/password credentials are rejected by the request validator.

Multiple canonical elements are reported because they create conflicting implementation evidence that should be investigated.

## Request safety and resource limits

- The default Requests timeout is 20 seconds. Requests uses this as a connection/read inactivity timeout, not a hard total wall-clock deadline for the complete download.
- The response-size ceiling limits how many response-body bytes the checker consumes; it is not a total-duration guarantee.
- The response body is streamed in chunks rather than read without a ceiling.
- The default maximum response body is 2 MiB (2,097,152 bytes).
- The default redirect ceiling is 10 hops.
- Timeout, response-size ceiling, redirect ceiling, and User-Agent can be configured from the CLI.
- The response is closed after reading, including when the size ceiling is exceeded.
- Only HTTP and HTTPS URLs are accepted.
- Embedded URL credentials, malformed ports, and whitespace in URLs are rejected.

The response-size ceiling limits the body bytes consumed by the checker. It does not make arbitrary URL fetching safe when the CLI is embedded in a server-side application.

## What the checker does not know

The checker cannot determine:

- whether Google, Bing, or another search engine indexed a URL
- which canonical a search engine selected
- whether a page ranks for a query
- whether a redirect is appropriate for the site's business intent
- how JavaScript changes the final rendered DOM
- how a crawler with a different user agent or network context will experience the URL
- whether authentication, WAF rules, geo restrictions, rate limits, or bot mitigation will change another crawler's response
- whether a URL is allowed or disallowed by the site's robots.txt rules

## Interpreting signals

Signals are observations that may deserve review; they are not automatic severity ratings.

Examples:

- `noindex` is an explicit directive observed in the page or response and should be checked against the intended indexing policy.
- Multiple canonical elements are an implementation inconsistency worth reviewing.
- A redirect chain may add unnecessary hops, but whether it should be changed depends on the site's redirect design.
- Missing title or meta description is reported as an absence, not as a prediction of ranking impact.
- A 4xx or 5xx status is reported as the observed HTTP result; the checker does not decide whether the URL should be indexed.

Use the evidence together with the site's intended architecture and deployment context.

## Responsible use

Only check URLs you are authorized to request. Respect applicable terms, rate limits, access controls, and network policies. This project does not attempt to bypass authentication, robots restrictions, WAF controls, or other access mechanisms.

This tool makes outbound requests to operator-supplied URLs. Do not expose it as an unauthenticated public URL-fetching service. A server-side deployment requires additional SSRF controls, network egress restrictions, authentication, rate limits, and abuse monitoring.
