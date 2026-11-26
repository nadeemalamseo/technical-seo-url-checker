# Security

## Scope

This project is a local command-line diagnostic that makes outbound HTTP requests to URLs supplied by the operator. It streams response bodies and enforces a configurable response-size ceiling, timeout, and redirect limit.

## Safe use

- Only check URLs you are authorized to access.
- Do not use the tool to bypass authentication or access controls.
- Respect site terms, rate limits, and network policies.
- Do not expose credentials, cookies, API keys, or private URLs in bug reports.
- Review redirect behavior before using the tool against large or automated URL sets.
- Do not expose this CLI through an unauthenticated public web endpoint.

## Server-side integration warning

If this code is embedded in a web application or run on a shared server, untrusted users may attempt to make it request internal services or cloud metadata endpoints (server-side request forgery / SSRF). The CLI's URL syntax checks and response-size limit are not a complete SSRF defense. Redirects can also move a request to a different destination, so a server deployment must disable automatic redirects or validate every redirect target. Add destination allowlists or robust private-network/IP-range blocking, DNS-rebinding-aware connection controls that bind validation to the actual connection, restricted outbound network access, authentication, rate limiting, and monitoring.

## Reporting a security concern

Do not publish sensitive details in a public issue. Contact the repository maintainer privately through the contact method available on the maintainer's GitHub profile.

This project does not promise that every network or application-layer risk is detected by the checker.
