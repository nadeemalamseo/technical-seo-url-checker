
# MarketLatch Technical SEO URL Checker — cPanel Upload Instructions

## What this package installs

The upload ZIP contains four parts:

1. The static Technical SEO URL Checker page and its CSS/JavaScript assets.
2. A companion WordPress plugin that stores and moderates user reviews and separate developer/QA feedback.
3. A parent-directory front controller so WordPress can serve a future /free-seo-tools/ directory page without replacing the physical folder needed by the static child tool.
4. A separate sitemap containing the static tool URL only.

Production tool URL:
https://marketlatch.com/free-seo-tools/technical-seo-url-checker/

Tool directory:
public_html/free-seo-tools/technical-seo-url-checker/

Separate sitemap:
public_html/free-seo-tools-sitemap.xml

## Before upload — use a staging directory and protect existing files

1. Open cPanel File Manager and go to the account home directory (the directory that contains `public_html`).
2. Create a temporary directory beside `public_html`, for example `.marketlatch-release-staging`. Do **not** create this directory inside the public web root.
3. Upload the ZIP into that staging directory and extract it there. Do not extract the ZIP directly into `public_html`.
4. Before copying anything into the live site, back up and inspect these exact destinations:
   - `public_html/free-seo-tools/` in its entirety, including any existing `index.php`, `index.html`, other tools or unrelated files.
   - `public_html/free-seo-tools-sitemap.xml`, if it already exists.
   - `public_html/wp-content/plugins/marketlatch-tool-reviews/`, if it already exists.
5. Compare every staged file against the destination. Copy only the listed package files. Never overwrite a different existing file without comparing it and retaining a restorable backup.
6. Do not replace WordPress core files, themes, other plugins, the root `.htaccess`, `robots.txt`, or Rank Math sitemap files.

## Copy the static checker files

After the staging comparison and backup are complete, copy the following paths individually:

- `free-seo-tools/technical-seo-url-checker/` into `public_html/free-seo-tools/technical-seo-url-checker/`.
- `free-seo-tools/index.php` is an optional WordPress parent-directory bridge, not required for the child checker. Do not copy it to production until the exact bridge has been tested on a staging clone with the same Apache/DirectoryIndex and WordPress rewrite behavior. If no suitable staging environment exists, leave this file in the staging extraction and do not install it yet.
- `free-seo-tools-sitemap.xml` into `public_html/free-seo-tools-sitemap.xml` only after backing up and checking any existing file with that exact name.

Do not copy the WordPress review plugin yet. The checker works without it; the review panel will explain that the review service is not connected. Keep the plugin staged until the Privacy Policy step below is complete.

Expected static paths after copying:

~~~text
public_html/
├── free-seo-tools/
│   └── technical-seo-url-checker/
│       ├── index.html
│       └── assets/
│           ├── css/styles.css
│           └── js/
│               ├── app.js
│               ├── html-inspector.js
│               ├── live-checker.js
│               ├── motion.js
│               └── reviews.js
└── free-seo-tools-sitemap.xml
~~~

The ZIP also contains the optional parent bridge, the WordPress review plugin, upload instructions and a proposed Privacy Policy addendum. It does not replace WordPress core, themes, existing plugins, the root `.htaccess`, `robots.txt` or Rank Math sitemaps.

## Privacy Policy and plugin installation — required order

1. Review `PRIVACY-POLICY-REVIEW-ADDENDUM.md` against your actual hosting, logging, backup and privacy practices.
2. Decide and publish the retention approach in the existing MarketLatch Privacy Policy. The current plugin does not automatically delete review records on a time schedule; administrators must delete records when they are no longer required or following a verified request. Do not publish a shorter retention promise unless the site implements it.
3. Copy the plugin file from the staging directory into `public_html/wp-content/plugins/marketlatch-tool-reviews/` after backing up any existing plugin directory.
4. Keep the plugin inactive until the Privacy Policy wording is published and a staging/controlled test environment is ready.
5. Activate the plugin only in that staging/controlled test environment first.
6. Verify the Tool Reviews menu and test Administrator-versus-Editor permissions, pending submissions, approval/rejection, review averages and dynamic schema.
7. Do not activate the production plugin or accept genuine public reviews until those tests pass and the Privacy Policy is published.

Uploading the static checker while keeping the plugin staged/inactive does not enable review submission storage. When the review endpoint is unavailable, the review form remains hidden and the core checker stays usable.

## Create a protected WordPress staging site before plugin testing

The existing static folder `/ml-freetool/` is not a WordPress staging clone. The review plugin must be tested in a separate WordPress installation on a dedicated staging subdomain before any production activation.

Recommended staging origin: `https://reviews-staging.marketlatch.com/` (create this only after confirming DNS and SSL are configured).

1. **Back up production first.** Create and download a full files-and-database backup. Do not use “Push to Live” at any point during this review project.
2. **Check Softaculous first.** In cPanel open **Exclusive for Namecheap Customers → Softaculous Apps Installer → All Installations**. If the MarketLatch production WordPress installation is listed, use its **Create Staging** action and choose the dedicated staging subdomain as the destination domain, leaving **In Directory** empty so WordPress is installed at the subdomain root. Namecheap documents this flow in [How to work with scripts in Softaculous](https://www.namecheap.com/support/knowledgebase/article.aspx/1258/2182/how-to-work-with-scripts-in-softaculous/). If your site is not managed by Softaculous, follow its [WordPress staging guide](https://www.namecheap.com/support/knowledgebase/article.aspx/10076/2187/how-to-create-a-wordpress-staging-site/): create a fresh WordPress installation at the staging subdomain root, then use the already-installed All-in-One WP Migration plugin to export production and import the copy into staging.
3. **Use a subdomain root, not a path such as `marketlatch.com/staging/`.** The checker calls the REST API at the origin-root path `/wp-json/marketlatch/v1/tool-reviews/technical-seo-url-checker`. A subdirectory clone could make that request hit the production WordPress origin instead of the staging installation. Keep the staging WordPress `home_url` and the checker page on the same staging subdomain.
4. **Protect it before testing.** In cPanel File Manager identify the staging subdomain's document root and enable **Directory Privacy** for that whole root. Set a strong password. Also disable search-engine visibility in the staging WordPress/Softaculous settings; that is an extra safeguard, not a replacement for password protection. Do not add the staging URL to any sitemap or Search Console property.
5. **Disable live integrations on the clone.** Before testing, disable outgoing mail/SMTP, FluentCRM automations, WooCommerce checkout/payment gateways, live analytics/ad pixels and any other integration that could send a real message, charge money, alter customer data or call a production API. Disable WordPress Cron on staging through Softaculous WordPress Manager or an equivalent staging-only setting. Keep the production site and its scheduled tasks untouched.
6. **Apply the review Privacy Policy addendum on staging.** Use the staging copy of the Privacy Policy for the test environment. Keep the production policy unchanged until the text is approved and the staging workflow passes.
7. **Install and activate the review plugin only on staging.** Upload `marketlatch-tool-reviews.php` to the staging WordPress plugin directory, then activate it in the staging dashboard. Do not install or activate it on production at this stage.
8. **Copy the development checker page to staging.** Use the development/source HTML with its `noindex,follow` directive (not the indexable production HTML) and copy the CSS/JavaScript assets to `/free-seo-tools/technical-seo-url-checker/` on the staging subdomain. Ensure the page and its `/wp-json/` endpoint resolve on the same staging hostname.
9. **Use clearly synthetic test submissions only.** Test user and developer/QA flows with a test display name and test text. Publish a test user review only on staging to verify the average and dynamic schema, then delete all test records. Never present staging test content as a real customer review.
10. **Never push the staging database or files to production.** This staging clone is for review-plugin verification only. The production checker, WordPress database, customers, orders, CRM contacts, live email setup and Rank Math configuration must remain unchanged.

A staging clone contains a copy of the production database and may therefore contain customer, order, contact and user data. Keep access restricted, disable integrations as above, and delete the staging clone and its backup files securely after the review project is completed, unless there is an approved reason to retain it.

The current review plugin candidate is v1.1.2. It stores a private snapshot of the required publication consent (exact statement, version identifier and UTC timestamp) with each accepted submission and displays that snapshot in the Administrator moderation panel. The consent snapshot is not included in public review API output. A submission without a saved consent snapshot must not be published.

## How reviews work

- Visitors choose either “I used the checker” or “I helped develop or test the checker”.
- Tool users can submit a 1–5 star rating and written feedback.
- Developer / QA contributors can submit written feedback, but they are not asked for a star rating.
- Every submission is saved as Pending. It does not appear publicly until an administrator publishes it.
- The reviewer role is self-reported. Check the submitter's relationship and the accuracy of the feedback before publishing.
- Only published tool-user reviews count toward the visible average and dynamic SoftwareApplication review schema.
- Developer / QA feedback is displayed in a separate labelled section and never enters the user average or review schema.
- If there are no approved user reviews, the page says it is not rated yet and emits no SoftwareApplication rating schema.
- The form does not ask for an email address. It stores a display name, feedback, reviewer type and (for tool users) rating in WordPress. A temporary HMAC-derived identifier and counter are used for rate limiting; the plugin does not intentionally store the raw IP address in the review record or rate-limit key.
- The form uses a complete same-origin request check (scheme, hostname and effective port), a honeypot, strict JSON field validation, a serialized five-submission-per-hour rate limit keyed to the server's REMOTE_ADDR value, and manual moderation. It does not rely on a client-supplied completion timestamp. Visitors behind the same reverse proxy or shared gateway may share a rate-limit allowance. These are basic anti-spam controls, not a CAPTCHA or a guarantee against all abuse.

Privacy policy release task: before activating the plugin, review the included `PRIVACY-POLICY-REVIEW-ADDENDUM.md`, adapt it to your actual hosting, server-log, backup and privacy practices, decide the retention approach, and publish the approved wording in the existing MarketLatch Privacy Policy. The current plugin does not automatically delete old reviews; do not promise automatic deletion or a fixed retention period unless the implementation supports it.

## Parent /free-seo-tools/ path — no thin directory page

No published or draft WordPress page with the slug free-seo-tools was found in the connected page inventory when this package was prepared.

The included free-seo-tools/index.php is intended to pass a direct request for /free-seo-tools/ to WordPress while the physical directory contains static child tools. Its behavior depends on your hosting Apache/DirectoryIndex and WordPress rewrite configuration and has not been demonstrated on your hosting account. Treat it as optional until tested on a staging clone. The child tool has its own index.html and does not depend on the parent bridge.

When you later create the free-seo-tools page in WordPress, verify the parent path and child URL together in staging before installing the bridge. A parent page's noindex directive does not automatically apply to child tool URLs. The individual tool remains self-canonical and index,follow.

## First checks after static checker upload (plugin still inactive)

1. Open `https://marketlatch.com/free-seo-tools/technical-seo-url-checker/`.
2. Confirm the page loads with its stylesheet and all five JavaScript assets.
3. Confirm the canonical and `og:url` match the production URL and that robots metadata is `index,follow`.
4. Confirm the static checker remains usable with the review plugin inactive. The review form should stay hidden and the review panel should explain that the review service is not connected.
5. Test live URL input, local HTML paste, HTML file selection, the 2 MiB source boundary, Clear controls and Save as PDF.
6. Test a live URL knowing browser CORS, DNS, TLS and network restrictions may prevent some external websites from being read. This is not automatically an SEO failure.

After the Privacy Policy update has been published, copy and activate the plugin in a staging or controlled test environment. Test the REST endpoint, valid and invalid submissions, request-size enforcement, origin scheme/host/port checks, pending state, Administrator-versus-Editor permissions, approval/rejection, rating-average recalculation, developer-feedback separation and dynamic SoftwareApplication JSON-LD. Do not accept genuine public submissions until those tests pass.

## Structured data and review integrity

The static page's base JSON-LD graph reuses the Market Latch Organization, WebSite and Nadeem Alam Person identifiers. The WordPress review endpoint adds a separate SoftwareApplication graph only when there is at least one published tool-user review with a valid rating. Google documents a free app with offers.price: 0 and rating or review data as the SoftwareApplication rich-result model.

No developer/QA feedback, self-written testimonial, unpublished review or unverified rating is added to the user aggregate. Google requires review/rating data to be genuine and visible on the marked-up page. Rich-result display is never guaranteed.

Google references:
- SoftwareApplication: https://developers.google.com/search/docs/appearance/structured-data/software-app
- Review snippets: https://developers.google.com/search/docs/appearance/structured-data/review-snippet
- JavaScript-generated structured data: https://developers.google.com/search/docs/appearance/structured-data/generate-structured-data-with-javascript

## Sitemap handling — keep Rank Math untouched

The separate static-tools sitemap is:
https://marketlatch.com/free-seo-tools-sitemap.xml

It lists the production checker URL only. Submit this sitemap separately in Google Search Console if desired. Do not replace, edit, regenerate or overwrite:
- https://marketlatch.com/sitemap_index.xml
- Any Rank Math sitemap file
- The WordPress root robots.txt
- The WordPress root .htaccess

This package does not add a sitemap reference to robots.txt or the Rank Math sitemap index. Any future integration requires its own review and explicit approval.

## Rollback

Before copying staged files, keep backups of any existing public_html/free-seo-tools/, public_html/free-seo-tools-sitemap.xml and wp-content/plugins/marketlatch-tool-reviews/ paths. To roll back this tool, remove only the tool's directory and the package-created free-seo-tools-sitemap.xml. Deactivate and remove only the MarketLatch Tool Reviews plugin if you are also rolling back the review system. Do not remove the entire free-seo-tools directory if it contains other tools or the front controller required by a future directory page.

## Release boundaries

The checker itself remains a static HTML/CSS/JavaScript application. The reviews feature requires the companion WordPress plugin to be activated. The package does not deploy to the hosting account, publish a parent directory page, modify live WordPress pages or Privacy Policy, alter Rank Math, or edit root sitemap/robots/.htaccess files. Owner-run cPanel upload, plugin activation, privacy-policy review and post-upload QA are still required.
