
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

## Before upload — protect existing files

1. Sign in to cPanel and open File Manager.
2. Open public_html.
3. Inspect whether free-seo-tools/ already exists. Back it up before merging. Do not replace an existing index.php, index.html, other tools or unrelated files without reviewing them.
4. Inspect wp-content/plugins/. Confirm there is no existing marketlatch-tool-reviews/ folder before extracting the new plugin.
5. Do not replace WordPress core files, themes, other plugins, the root .htaccess, robots.txt, or Rank Math sitemap files.

## Upload and extract

1. Upload the ZIP package into public_html/.
2. Select the ZIP and choose Extract.
3. Set the extraction destination to public_html/ — not the tool's final subdirectory.
4. Confirm the relevant structure:

~~~text
public_html/
├── free-seo-tools/
│   ├── index.php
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
├── free-seo-tools-sitemap.xml
└── wp-content/
    └── plugins/
        └── marketlatch-tool-reviews/
            └── marketlatch-tool-reviews.php
~~~

The ZIP includes the named static-tool files, companion review plugin file, parent front controller, separate sitemap, upload instructions, and a ready-to-review Privacy Policy addendum. It does not replace WordPress core, any existing plugin, theme, the root .htaccess, robots.txt or Rank Math's sitemap.

## Activate the companion review plugin

The review form is included in the static page, but it needs WordPress to store submissions. The plugin file is copied into the WordPress plugin directory by the package; extraction does not activate it automatically.

1. Open the MarketLatch WordPress Dashboard.
2. Go to Plugins → Installed Plugins.
3. Find MarketLatch Tool Reviews.
4. Click Activate.
5. Confirm that a Tool Reviews menu appears in the WordPress Dashboard.

This plugin creates a private moderation content type and a public REST endpoint for this one tool. It does not create a public review archive or add a WordPress page.

## How reviews work

- Visitors choose either “I used the checker” or “I helped develop or test the checker”.
- Tool users can submit a 1–5 star rating and written feedback.
- Developer / QA contributors can submit written feedback, but they are not asked for a star rating.
- Every submission is saved as Pending. It does not appear publicly until an administrator publishes it.
- The reviewer role is self-reported. Check the submitter's relationship and the accuracy of the feedback before publishing.
- Only published tool-user reviews count toward the visible average and dynamic SoftwareApplication review schema.
- Developer / QA feedback is displayed in a separate labelled section and never enters the user average or review schema.
- If there are no approved user reviews, the page says it is not rated yet and emits no SoftwareApplication rating schema.
- The form does not ask for an email address. It stores a display name, feedback, reviewer type and (for tool users) rating in WordPress. A temporary HMAC-hashed network identifier is used for an anti-spam rate limit for up to one hour; the raw IP address is not saved by this plugin.
- The form uses a same-site request check, honeypot field, minimum completion time and a five-submission-per-hour per-network rate limit. These are basic anti-spam controls, not a CAPTCHA or guarantee against all abuse.

Privacy policy release task: before activating the plugin, review the included PRIVACY-POLICY-REVIEW-ADDENDUM.md, adapt it to your actual hosting and privacy practices, and add the approved wording to the existing MarketLatch Privacy Policy. The addendum describes review submissions, display names, ratings, moderation/publication and the temporary hashed rate-limiting identifier. Do not activate the plugin until this policy update is published.

## Parent /free-seo-tools/ path — no thin directory page

No published or draft WordPress page with the slug free-seo-tools was found in the connected page inventory when this package was prepared.

The included free-seo-tools/index.php passes a direct request for /free-seo-tools/ to WordPress. This reserves the URL for a future normal WordPress page. Until you create that page, the parent URL will be handled by WordPress (normally as a 404); the child tool URL works independently because it has its own index.html.

When you later create the free-seo-tools page in WordPress, publish it with the intended indexing setting. A parent page's noindex directive does not automatically apply to child tool URLs. The individual tool remains self-canonical and index,follow.

## First checks after extraction and activation

1. Open https://marketlatch.com/free-seo-tools/technical-seo-url-checker/
2. Confirm the MarketLatch page loads with CSS, all five JavaScript files and the review section.
3. Confirm the page source has:
   - Canonical: https://marketlatch.com/free-seo-tools/technical-seo-url-checker/
   - og:url: the same production URL
   - Robots meta: index,follow
4. Open this public REST endpoint in a browser:
   https://marketlatch.com/wp-json/marketlatch/v1/tool-reviews/technical-seo-url-checker
   It should return JSON with a summary and empty review arrays before the first approved submissions.
5. Submit a genuine test entry only if you have actually used or helped test the tool. It should appear as Pending in Tool Reviews.
6. Approve it from WordPress only after checking the role and content. Confirm it appears in the correct public section. A developer/QA note must not change the star average.
7. Test one HTML-source inspection, report findings and Save as PDF.
8. Test a live URL knowing browser CORS restrictions may prevent some external websites from being read. This is an expected tool limitation, not necessarily a server failure.
9. After at least one genuine user review is approved, use Google's Rich Results Test against the live URL and inspect rendered HTML to see whether the dynamic SoftwareApplication JSON-LD is processed.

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

Before extraction, keep backups of any existing public_html/free-seo-tools/ and wp-content/plugins/marketlatch-tool-reviews/ directories. To roll back this tool, remove only the tool's directory and the package-created free-seo-tools-sitemap.xml. Deactivate and remove only the MarketLatch Tool Reviews plugin if you are also rolling back the review system. Do not remove the entire free-seo-tools directory if it contains other tools or the front controller required by a future directory page.

## Release boundaries

The checker itself remains a static HTML/CSS/JavaScript application. The reviews feature requires the companion WordPress plugin to be activated. The package does not deploy to the hosting account, publish a parent directory page, modify live WordPress pages or Privacy Policy, alter Rank Math, or edit root sitemap/robots/.htaccess files. Owner-run cPanel upload, plugin activation, privacy-policy review and post-upload QA are still required.
