# Privacy Policy Addendum — MarketLatch Tool Reviews

Use this proposed section in the existing MarketLatch Privacy Policy before activating the MarketLatch Tool Reviews plugin. Review the wording against your actual hosting, server-log, backup and privacy practices before publishing.

## Reviews and feedback submitted on our free SEO tools

When you submit a review or feedback through a MarketLatch tool page, we collect the display name you provide, the written feedback, and the feedback type you select (tool user or developer / QA contributor). If you submit as a tool user, we also collect the 1–5 star rating you select. The form does not request an email address. The form requires you to tick a publication-consent checkbox. To retain evidence of what you agreed to, we store the exact consent wording, its version identifier, and a UTC timestamp with the private moderation record. This consent snapshot is accessible to authorized administrators and is not displayed with the public review.

We use this information to review submissions, moderate them, publish approved feedback on the relevant tool page, and — for approved tool-user reviews only — calculate the displayed user rating and review count. Developer / QA feedback is displayed separately and is not included in the public tool-user rating.

Submissions are initially stored as pending records in our WordPress website and are not displayed publicly until an administrator approves them. Approved submissions may appear on the relevant MarketLatch tool page with the display name, feedback text, rating (for tool-user reviews), and publication date.

## Spam prevention

To reduce automated or excessive submissions, the review form uses a same-origin request check that compares scheme, hostname and effective port, a hidden honeypot field, strict JSON field validation and a serialized rate limit of five submissions per hour. For the rate limit, the website reads the network address in the server's REMOTE_ADDR value and creates an HMAC-derived identifier using the WordPress authentication salt. A transient counter expires after one hour; a short-lived database lock uses that derived identifier while the counter is updated. The plugin does not intentionally store the raw IP address in the review record or rate-limit key. Visitors using the same reverse-proxy or shared gateway address may share a rate-limit allowance. The plugin does not rely on a browser-supplied completion timestamp. Hosting providers, servers, security tools and proxy services may independently process technical connection information under their own logging and privacy practices.

## Storage, publication and removal requests

Review submissions and their consent snapshots are stored in our WordPress website as moderation records. Pending submissions and their consent details are visible to authorized site administrators. Approved submissions are visible to public visitors on the relevant tool page; the consent snapshot remains private. The current plugin does not automatically delete review records after a fixed number of days or months. Records remain in the WordPress moderation system until an authorized administrator deletes them or a verified removal request is processed. Approved reviews may remain visible while they are relevant to the tool. MarketLatch should periodically review whether stored feedback is still required and remove records that are no longer needed.

To ask us to correct or remove a review you submitted, contact MarketLatch using the contact details on our Contact page or info@marketlatch.com. We may need enough information to locate the submission and verify that the request relates to you.

We do not sell review submissions. We do not send the review content to an external review aggregation platform through this plugin. The review form itself does not ask for an email address.

## Accuracy and transparency

Only feedback that has been reviewed and approved is displayed. The role selected in the form is self-reported and is checked by an administrator before publication; it is not independently verified by the form. Developer / QA feedback is clearly identified and is not represented as an independent user review or included in the tool's user-rating average.
