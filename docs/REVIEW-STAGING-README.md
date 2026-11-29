# MarketLatch Review-System Staging Package

## Purpose

This is a **staging-only** package for testing the MarketLatch Tool Reviews WordPress plugin with the Technical SEO URL Checker. It is not the production deployment ZIP.

Target example:
- Staging origin: `https://reviews-staging.marketlatch.com/`
- Staging WordPress document root: the subdomain's document root in cPanel
- Static checker path: `/free-seo-tools/technical-seo-url-checker/`
- Review API path: `/wp-json/marketlatch/v1/tool-reviews/technical-seo-url-checker`

The WordPress installation must be at the root of the staging subdomain. The checker calls an origin-root `/wp-json/` endpoint; do not put the cloned WordPress site in a subdirectory such as `/staging/` unless the code is changed and separately tested.

## Package contents

The archive contains only:
- `free-seo-tools/technical-seo-url-checker/index.html` — development HTML with `noindex,follow` retained and the approved production canonical retained
- `free-seo-tools/technical-seo-url-checker/assets/` — CSS and JavaScript assets
- `wp-content/plugins/marketlatch-tool-reviews/marketlatch-tool-reviews.php` — companion review plugin v1.1.2
- `PRIVACY-POLICY-REVIEW-ADDENDUM.md` — proposed policy text for review on staging
- `REVIEW-STAGING-README.md` — this guide

The archive deliberately excludes:
- The production `index,follow` HTML variant
- `free-seo-tools/index.php` parent directory front controller
- The production free-tools sitemap
- WordPress core, themes, customer/order database, backups or credentials
- Any activation action; the plugin is simply copied into the plugin directory

## Gate 0 — Prepare staging safely

1. Create a dedicated subdomain (example `reviews-staging.marketlatch.com`) in cPanel and ensure DNS and SSL are ready.
2. Create a staging WordPress clone at that subdomain's document-root, not a subdirectory. A Softaculous staging clone is preferred when the production installation is listed under cPanel → Exclusive for Namecheap Customers → Softaculous Apps Installer → All Installations → Create Staging. If it is not listed, use the existing All-in-One WP Migration plugin to export production and import into a fresh WordPress install at the staging subdomain root.
3. Before cloning, take a restorable full backup. Never use a staging-to-production “Push to Live” operation during this work.
4. Verify on staging **Settings → General** that both WordPress Address and Site Address use the staging subdomain, and check that `https://reviews-staging.marketlatch.com/wp-json/` returns a WordPress REST API response.
5. Enable cPanel **Directory Privacy** for the entire staging document root. Set a strong password. Search-engine visibility / noindex is an additional safeguard, not a substitute for password protection. Keep the staging domain out of all sitemaps and Search Console.
6. A clone may contain real customers, orders, contacts, user accounts and credentials. Keep it private and restrict access to the people performing QA. Disable staging-only outbound SMTP/email delivery, FluentCRM automations, WooCommerce checkout/payment gateways, Google Site Kit/analytics, ad pixels and integrations that could change live data or send notifications. Disable WordPress Cron on staging or ensure its scheduled jobs cannot call live services. Do not change production settings while doing this.
7. Do not run public review collection on staging. Use only clearly labelled synthetic QA submissions.

Namecheap guidance:
- [Create a WordPress staging site](https://www.namecheap.com/support/knowledgebase/article.aspx/10076/2187/how-to-create-a-wordpress-staging-site/)
- [Work with scripts in Softaculous](https://www.namecheap.com/support/knowledgebase/article.aspx/1258/2182/how-to-work-with-scripts-in-softaculous/)

## Gate 1 — Install the staging package

1. Download the artifact named `marketlatch-technical-seo-url-checker-review-staging` from the GitHub Actions run that produced it.
2. In cPanel File Manager, open the **staging subdomain's document root**, not production `public_html` unless the staging subdomain explicitly uses a separate root and you have confirmed it.
3. Upload and extract this ZIP into that staging document root. It merges only the two listed directories:
   - `free-seo-tools/technical-seo-url-checker/`
   - `wp-content/plugins/marketlatch-tool-reviews/`
   Do not overwrite WordPress core or any existing unrelated files. Back up a same-name plugin directory before replacing it.
4. Copy the development checker page to:
   `https://reviews-staging.marketlatch.com/free-seo-tools/technical-seo-url-checker/`
5. Check source HTML: robots meta must still be `noindex,follow`; canonical remains the production tool URL. The staging environment is protected; do not remove its password protection just to test it.
6. Review the proposed Privacy Policy addendum in the staging copy. It must accurately match the staging host's actual logging, backup, server and privacy practices. This is a review draft, not legal advice and not a command to publish unreviewed text.
7. Activate **MarketLatch Tool Reviews** on staging only. Confirm the Tool Reviews menu appears for an Administrator. Verify that an Editor cannot moderate or publish review records.
8. Visit the staging checker page while authenticated through Directory Privacy. Confirm the API request goes to the staging subdomain:
   `https://reviews-staging.marketlatch.com/wp-json/marketlatch/v1/tool-reviews/technical-seo-url-checker`
   It must not reach `marketlatch.com`.

## Gate 2 — Integration and moderation QA

Use synthetic names and clearly labelled test comments. Do not invent or publish fake customer testimonials.

| Test | Expected result |
|---|---|
| Plugin activation | No PHP fatal; Tool Reviews menu appears for Administrator |
| Editor capability | Editor cannot moderate/publish Tool Reviews |
| GET with no records | Empty reviews, count 0, average null, schema null |
| Form when API fails | Review form stays hidden; checker itself remains usable |
| Valid user review | POST returns 202; record is Pending |
| Pending review privacy | Pending review is absent from public GET and public display |
| Consent audit trail | Administrator can see the exact consent statement, version and UTC timestamp; consent data is absent from public GET |
| Missing consent evidence | A moderation record without a consent snapshot must not be published |
| Pending aggregate | Rating count stays 0; no SoftwareApplication review schema |
| Publish test user review | Public GET includes display name, comment, rating and date; average/count update |
| Dynamic output | SoftwareApplication JSON-LD appears only after at least one approved user review exists |
| Developer / QA feedback | Separate public section after approval; no star rating; no effect on user average/schema |
| Reject/trash review | It is not public; aggregate and count exclude it after cache invalidation |
| Consent / field validation | Missing consent, invalid type, rating outside 1–5, invalid reviewer type, short/long text rejected |
| Request size | Body over 10,000 bytes rejected before JSON parsing |
| Origin validation | Wrong scheme, host or effective port rejected |
| Honeypot | Non-empty hidden company website field rejected |
| Rate limit | Sixth submission within one hour from the same server-observed address rejected; gateway-sharing caveat understood |
| Output safety | Review names/text are rendered as text, not executable HTML; public response contains no private email field |
| Retention | Pending/published records remain until admin deletes them; no automatic retention expiry is assumed |
| Indexing | Staging page stays noindex and Directory Privacy stays enabled |

After test execution:
1. Record the expected and actual result for every row, including the PHP/WP version, browser, date, and any server/PHP error log findings.
2. Delete all synthetic QA submissions from staging and verify the aggregate is back to zero and schema is absent.
3. Keep the staging copy private while any real customer/order information remains in it.
4. Do **not** push the staging database or files to production.
5. If the clone is no longer needed, deactivate/remove the plugin on staging, then securely delete the staging clone and exported backups unless there is a separately approved reason to retain them.

## Gate 3 — Production approval is separate

Passing staging tests does not automatically authorize a production deployment.

Before any production activation:
- Review and approve the real Privacy Policy wording and retention approach.
- Decide whether ToS §9 needs a user-submitted-content / publication / prohibited-content / moderation clause.
- Confirm the cPanel/WordPress PHP version and production backup/restore point.
- Review staging QA evidence and any remaining findings.
- Prepare a production-specific package and a maintenance/rollback plan.
- Obtain explicit production deployment approval.

The production checker must remain usable without the plugin. Do not activate the plugin on the live website, do not copy the staging database to production, and do not submit synthetic QA reviews as user reviews.
