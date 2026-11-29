from pathlib import Path

root = Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text(encoding="utf-8")
app = (root / "assets/js/app.js").read_text(encoding="utf-8")
reviews = (root / "assets/js/reviews.js").read_text(encoding="utf-8")
inspector = (root / "assets/js/html-inspector.js").read_text(encoding="utf-8")
php = (root / "wordpress-plugin/marketlatch-tool-reviews/marketlatch-tool-reviews.php").read_text(encoding="utf-8")

checks = {
    "URL form starts hidden and POST-only": '<form id="url-form" method="post" action="" novalidate hidden>' in html,
    "HTML form starts hidden and POST-only": '<form id="html-form" method="post" action="" novalidate hidden>' in html,
    "Review form starts hidden and POST-only": '<form id="tool-review-form" class="tool-review-form" method="post" action="" hidden>' in html,
    "No-script safety disclosure exists": "JavaScript is required." in html and "cannot be submitted accidentally" in html,
    "Core forms exposed only after handlers": app.rfind("urlForm.hidden = false;") > app.rfind('clearHtmlButton.addEventListener("click"'),
    "Review form only revealed after successful REST response": "form.hidden = false;" in reviews and "form.hidden = true;" in reviews and reviews.index("form.hidden = false;") < reviews.rindex("form.hidden = true;"),
    "Review privacy disclosure distinguishes pending from published retention": "while a submission is pending" in html and "while it remains published" in html and "until reviewed" not in html,
    "Review privacy disclosure states no email and one-hour HMAC rate limit": "does not ask for an email address" in html and "expires after one hour" in html and "five submissions per hour" in html,
    "Client-controlled timestamp removed": "form_started_at" not in html and "form_started_at" not in reviews and "form_started_at" not in php,
    "Dedicated review capability type": "array( 'mltr_review', 'mltr_reviews' )" in php,
    "Moderation caps granted on activation or admin migration": "register_activation_hook( __FILE__" in php and "maybe_upgrade_capabilities" in php,
    "Complete origin scheme/host/effective-port comparison": "origin_scheme !== $site_scheme" in php and "$origin_port === $site_port" in php,
    "Request byte limit precedes JSON parsing": php.index("strlen( $raw_body ) > self::MAX_BODY_BYTES") < php.index("json_decode( $raw_body, true )"),
    "Strict JSON field type and consent validation": "is_string( $params[ $field ] )" in php and "true !== $params['consent']" in php,
    "Versioned publication consent is stored privately with UTC timestamp": "CONSENT_VERSION = '2026-11-29-v1'" in php and "_mltr_consent_given" in php and "_mltr_consent_version" in php and "_mltr_consent_text" in php and "_mltr_consent_at_utc" in php and "current_time( 'mysql', true )" in php,
    "Administrator moderation panel displays saved consent snapshot": "Consent wording recorded" in php and "No recorded consent snapshot" in php,
    "Frontend checkbox wording matches the server-stored consent snapshot": "I confirm this feedback reflects my own experience or testing, and I allow MarketLatch to publish it with the display name above after moderation." in html and "const CONSENT_TEXT = 'I confirm this feedback reflects my own experience or testing, and I allow MarketLatch to publish it with the display name above after moderation.';" in php,
    "Review aggregate is cached and avoids unbounded ID loop": "get_rating_summary()" in php and "SUMMARY_CACHE_TTL" in php and "posts_per_page'         => -1" not in php,
    "Rate-limit recovery and release use atomic token-bound deletion": "private static function delete_lock_if_value_matches" in php and "BINARY option_value = BINARY %s" in php and php.count("self::delete_lock_if_value_matches(") >= 2,
    "Stale lock timeout is explicit": "RATE_LIMIT_LOCK_STALE_AFTER = 30" in php,
    "Public review display uses the aggregate rating rule": "self::get_review_ratings( $user_posts )" in php and "MAX(CAST(meta_value AS UNSIGNED))" in php,
    "Plugin release version is 1.1.2": " * Version: 1.1.2" in php and "const VERSION      = '1.1.2';" in php,
    "Duplicate page-title detection is implemented": "const duplicateTitle = titleNodes.length > 1" in inspector,
    "Duplicate meta-description detection is implemented": "const duplicateDescription = descriptionNodes.length > 1" in inspector,
    "Duplicate and contradictory robots directives are flagged": "contradictoryRobots" in inspector and "duplicateRobots" in inspector,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS " if passed else "FAIL ") + name)
print(f"\\n{len(checks) - len(failed)}/{len(checks)} release-remediation static checks passed")
if failed:
    raise SystemExit(1)