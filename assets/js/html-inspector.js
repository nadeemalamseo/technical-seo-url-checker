(() => {
  "use strict";

  const MAX_SOURCE_BYTES = 2 * 1024 * 1024;
  const encoder = new TextEncoder();

  function finding(id, label, status, evidence, explanation) {
    return { id, label, status, evidence, explanation };
  }

  function neutralizeRemoteResources(source) {
    const jsonLdBlocks = [];
    let tokenPrefix = "__MARKETLATCH_JSONLD_BLOCK_";
    while (source.includes(tokenPrefix)) tokenPrefix = "_" + tokenPrefix;

    let safe = source.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (block, attributes, content) => {
      const typeMatch = attributes.match(/\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const typeValue = typeMatch ? typeMatch.slice(1).find(value => value !== undefined) || "" : "";
      if (typeValue.split(";")[0].trim().toLowerCase() !== "application/ld+json") return block;
      const token = tokenPrefix + jsonLdBlocks.length + "__";
      jsonLdBlocks.push({ token, content });
      return token;
    });

    safe = safe
      .replace(/<style\b[^>]*>[\s\S]*?(?:<\/style\s*>|$)/gi, "")
      .replace(/<(iframe|frame|object|embed)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<(iframe|frame|object|embed|applet|portal)\b[^>]*\/?\s*>/gi, "")
      .replace(/<base\b[^>]*\/?\s*>/gi, "")
      .replace(/<meta\b(?=[^>]*http-equiv\s*=\s*["']?refresh)[^>]*\/?\s*>/gi, "");
    safe = safe.replace(/<([a-z][\w:-]*)\b[^>]*>/gi, (tag) => {
      const name = (tag.match(/^<([a-z][\w:-]*)/i) || [, ""])[1].toLowerCase();
      if (name === "link") {
        const rel = (tag.match(/\brel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i) || []).slice(1).find(Boolean) || "";
        if (!rel.split(/\s+/).some(value => value.toLowerCase() === "canonical")) return "";
        const href = (tag.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i) || []).slice(1).find(value => value !== undefined);
        return href === undefined ? '<link rel="canonical">' : '<link rel="canonical" href="' + href.replace(/"/g, "&quot;") + '">';
      }
      return tag
        .replace(/\s(?:src|srcset|poster|srcdoc|data|background|manifest|ping|action|formaction|codebase|archive)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .replace(/\sstyle\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .replace(name === "image" || name === "use" || name === "feimage" ? /\s(?:href|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi : /$a/, "");
    });

    for (const block of jsonLdBlocks) {
      safe = safe.replace(block.token, '<script type="application/ld+json">' + block.content + '</script>');
    }
    return safe;
  }

    function inspect(source, baseUrl) {
    if (typeof source !== "string" || !source.trim()) {
      throw new Error("The supplied HTML is empty. Paste or select a non-empty HTML document.");
    }
    const bytes = encoder.encode(source).byteLength;
    if (bytes > MAX_SOURCE_BYTES) {
      throw new Error("The HTML source exceeds the 2 MiB limit. Reduce the file size and try again.");
    }
    if (!/<(?:!doctype\s+html|html\b|head\b|body\b)/i.test(source)) {
      throw new Error("The supplied text does not look like an HTML document. Check that you copied the page source, not visible page text.");
    }

    const safeSource = neutralizeRemoteResources(source);
    const doc = new DOMParser().parseFromString(safeSource, "text/html");
    const findings = [];
    const titleNodes = Array.from(doc.querySelectorAll("title"));
    const titleValues = titleNodes.map(node => (node.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean);
    const title = titleValues[0] || "";
    const duplicateTitle = titleNodes.length > 1;
    const titleStatus = !title ? "ISSUE" : duplicateTitle || title.length > 60 ? "REVIEW" : "PASS";
    const titleEvidence = title ? title + " (" + title.length + " characters; " + titleNodes.length + " title element(s))" : "No title element or title text found";
    const titleExplanation = !title
      ? "Add a descriptive title element to the supplied HTML."
      : duplicateTitle
        ? "Multiple title elements were found. Keep one clear, page-specific title; browsers and search systems may interpret duplicate declarations inconsistently."
        : title.length > 60
          ? "The title is relatively long. Review how it may be displayed; there is no universal character limit."
          : "One non-empty title element is present in the supplied source.";
    findings.push(finding("title", "Page title", titleStatus, titleEvidence, titleExplanation));

    const descriptionNodes = Array.from(doc.querySelectorAll('meta[name="description" i]'));
    const descriptionValues = descriptionNodes.map(node => (node.getAttribute("content") || "").replace(/\s+/g, " ").trim()).filter(Boolean);
    const description = descriptionValues[0] || "";
    const duplicateDescription = descriptionNodes.length > 1;
    const descriptionStatus = !description ? "ISSUE" : duplicateDescription || description.length > 160 ? "REVIEW" : "PASS";
    const descriptionEvidence = description ? description + " (" + description.length + " characters; " + descriptionNodes.length + " description element(s))" : "No non-empty meta description found";
    const descriptionExplanation = !description
      ? "Add a concise, page-specific meta description."
      : duplicateDescription
        ? "Multiple meta description elements were found. Keep one accurate, page-specific description to avoid conflicting declarations."
        : description.length > 160
          ? "Review the length and clarity. Search engines may generate a different snippet; 160 characters is not a fixed limit."
          : "One non-empty meta description is present in the supplied source.";
    findings.push(finding("description", "Meta description", descriptionStatus, descriptionEvidence, descriptionExplanation));

    const h1s = Array.from(doc.querySelectorAll("h1"));
    const h1Texts = h1s.map(node => (node.textContent || "").replace(/\s+/g, " ").trim());
    const nonEmptyH1s = h1Texts.filter(Boolean);
    const emptyH1Count = h1s.length - nonEmptyH1s.length;
    const h1Status = !h1s.length || !nonEmptyH1s.length ? "ISSUE" : h1s.length > 1 ? "REVIEW" : "PASS";
    const h1Evidence = !h1s.length ? "No H1 element found" :
      (nonEmptyH1s.length ? nonEmptyH1s.join(" | ") : "No non-empty H1 text found") +
      " (" + h1s.length + " found" + (emptyH1Count ? "; " + emptyH1Count + " empty" : "") + ")";
    const h1Explanation = !h1s.length ? "No H1 was found in this source. Check that the page has a clear main heading." :
      !nonEmptyH1s.length ? "An H1 element exists, but it contains no meaningful text. Add a descriptive main heading." :
      h1s.length > 1 ? "Multiple H1 elements were found. This is not automatically a ranking penalty; review whether they represent a clear page structure." :
      "One non-empty H1 element was found.";
    findings.push(finding("h1", "H1 heading", h1Status, h1Evidence, h1Explanation));

    const lang = (doc.documentElement.getAttribute("lang") || "").trim();
    findings.push(finding("language", "HTML language", lang ? "PASS" : "REVIEW",
      lang || "The html element has no lang attribute",
      lang ? "A non-empty lang attribute is present. This check does not validate the language code or confirm it matches the page content." : "Consider declaring the document language on the html element for accessibility and language identification."));

    const viewport = Array.from(doc.querySelectorAll('meta[name="viewport" i]'))
      .map(node => (node.getAttribute("content") || "").trim())
      .find(Boolean) || "";
    findings.push(finding("viewport", "Viewport meta", viewport.trim() ? "PASS" : "REVIEW",
      viewport.trim() || "No viewport meta element found",
      viewport.trim() ? "A non-empty viewport meta declaration is present. This check does not validate its settings or test the page's responsive layout." : "A viewport declaration is commonly needed for responsive mobile rendering."));

    const charset = Array.from(doc.querySelectorAll("meta[charset]"))
      .map(node => (node.getAttribute("charset") || "").trim())
      .find(Boolean) || Array.from(doc.querySelectorAll('meta[http-equiv="content-type" i]'))
      .map(node => (node.getAttribute("content") || "").match(/charset\s*=\s*([^;\s]+)/i)?.[1] || "")
      .map(value => value.trim())
      .find(Boolean) || "";
    findings.push(finding("charset", "Character encoding", charset ? "PASS" : "REVIEW",
      charset || "No charset declaration found in the HTML",
      charset ? "A character encoding declaration is present in the HTML source. The actual response encoding and declaration correctness are not verified." : "Consider declaring UTF-8 near the start of the document head. The actual HTTP response encoding cannot be confirmed from this source."));

    const canonicalNodes = Array.from(doc.querySelectorAll('link[rel~="canonical" i]'));
    const canonicalValues = canonicalNodes
      .map(node => (node.getAttribute("href") || "").trim())
      .filter(Boolean);
    const canonicalFinding = finding(
      "canonical",
      "Canonical link",
      canonicalNodes.length === 0 || (canonicalNodes.length === 1 && canonicalValues.length === 0)
        ? "REVIEW"
        : canonicalNodes.length > 1 ? "ISSUE" : "PASS",
      canonicalValues.length ? canonicalValues.join(" | ") : "No canonical link with a non-empty href found",
      canonicalNodes.length === 0
        ? "No canonical link was found in the supplied HTML. Confirm whether one is intended for this page."
        : canonicalNodes.length > 1
          ? "More than one canonical link was found. Review for conflicting declarations."
          : !canonicalValues.length
            ? "A canonical link element exists, but its href is missing or empty. Add a usable canonical URL or remove the empty declaration."
            : "One canonical link declaration with a non-empty href was found. URL syntax is checked when a page URL is available; this tool cannot determine whether search engines accept or select it."
    );
    if (canonicalValues.length && baseUrl) {
      try {
        const canonicalUrl = new URL(canonicalValues[0], baseUrl);
        if (!/^https?:$/.test(canonicalUrl.protocol)) throw new Error("Unsupported canonical scheme");
      } catch (_) {
        canonicalFinding.status = "ISSUE";
        canonicalFinding.evidence += " (invalid HTTP/HTTPS URL syntax against the supplied page URL)";
        canonicalFinding.explanation = "The canonical href could not be resolved as a valid HTTP or HTTPS URL against the supplied page URL. Review the canonical declaration.";
      }
    }
    findings.push(canonicalFinding);

    const robots = Array.from(doc.querySelectorAll('meta[name="robots" i], meta[name="googlebot" i]'))
      .map(node => ({ name: (node.getAttribute("name") || "").toLowerCase(), content: (node.getAttribute("content") || "").trim() }));
    const hasNoindexDirective = robots.some(item => /(?:^|[,\s])(?:noindex|none)(?:$|[,\s])/i.test(item.content));
    const hasUsableDirective = robots.some(item => Boolean(item.content));
    const groupedRobots = new Map();
    robots.forEach(item => {
      const tokens = (groupedRobots.get(item.name) || []).concat(item.content.toLowerCase().split(/[\s,]+/).filter(Boolean));
      groupedRobots.set(item.name, tokens);
    });
    let contradictoryRobots = false;
    groupedRobots.forEach(tokens => {
      const unique = new Set(tokens);
      if ((unique.has("noindex") || unique.has("none")) && (unique.has("index") || unique.has("all"))) contradictoryRobots = true;
      if ((unique.has("nofollow") || unique.has("none")) && (unique.has("follow") || unique.has("all"))) contradictoryRobots = true;
    });
    const robotsNameCounts = new Map();
    robots.forEach(item => robotsNameCounts.set(item.name, (robotsNameCounts.get(item.name) || 0) + 1));
    const duplicateRobots = Array.from(robotsNameCounts.values()).some(count => count > 1);
    const robotsStatus = hasNoindexDirective ? "ISSUE" : contradictoryRobots || duplicateRobots ? "REVIEW" : hasUsableDirective ? "PASS" : "REVIEW";
    findings.push(finding("robots-meta", "Meta robots directives", robotsStatus,
      robots.length ? robots.map(item => item.name + ": " + (item.content || "(empty directive)")).join(" | ") : "No robots/googlebot meta directive found",
      hasNoindexDirective
        ? "A noindex or none directive appears in the supplied HTML. The none value means noindex and nofollow. Confirm that this is intentional."
        : contradictoryRobots
          ? "Directives for the same crawler name contain contradictory index/noindex or follow/nofollow instructions. Review and consolidate them."
          : duplicateRobots
            ? "Multiple robots meta elements use the same crawler name. Review for redundant or conflicting declarations and keep one clear directive per crawler."
            : hasUsableDirective
              ? "Non-empty robots meta directives are present without a detected noindex or none token. HTTP X-Robots-Tag headers are not visible in supplied HTML."
              : robots.length
                ? "Robots meta elements are present, but their content is empty. Add an intentional directive or remove the empty elements; this check cannot infer server headers."
                : "No robots meta directive was found. This does not establish the server's robots headers or robots.txt rules."));

    const images = Array.from(doc.querySelectorAll("img"));
    const missingAlt = images.filter(img => !img.hasAttribute("alt"));
    findings.push(finding("image-alt", "Image alt attributes", images.length === 0 ? "NOT CHECKED" : missingAlt.length ? "ISSUE" : "PASS",
      images.length === 0 ? "No img elements found" : images.length + " image elements; " + missingAlt.length + " missing alt attribute(s)",
      images.length === 0 ? "No img elements were found in this source, so image alt coverage was not checked." : missingAlt.length ? "Some images have no alt attribute. Add meaningful alternatives where the image conveys information; use empty alt for decorative images." : "Every img element has an alt attribute. This confirms attribute presence only; the quality, usefulness and accuracy of alt text still require human review."));

    const headingNodes = Array.from(doc.querySelectorAll("h1,h2,h3,h4,h5,h6"));
    const headingCounts = { H1: 0, H2: 0, H3: 0, H4: 0, H5: 0, H6: 0 };
    let skipped = [];
    let previous = 0;
    for (const node of headingNodes) {
      const level = Number(node.tagName.slice(1));
      headingCounts["H" + level]++;
      if (previous && level > previous + 1) skipped.push("H" + previous + " to H" + level);
      previous = level;
    }
    const headingBreakdown = Object.entries(headingCounts)
      .map(([level, count]) => level + ": " + count)
      .join(" | ");
    findings.push(finding("heading-outline", "Heading outline", skipped.length ? "REVIEW" : headingNodes.length ? "PASS" : "NOT CHECKED",
      headingNodes.length ? headingNodes.length + " total headings; " + headingBreakdown + (skipped.length ? "; level jumps: " + skipped.join(", ") : "") : "No heading elements found; " + headingBreakdown,
      !headingNodes.length ? "No heading elements were found to assess." : skipped.length ? "Heading levels skip one or more levels. Review the outline for logical structure; a level jump is not automatically an SEO error." : "Heading counts by level are shown above. No heading-level jumps were detected in document order."));

    const links = Array.from(doc.querySelectorAll("a[href]"));
    let internal = 0, external = 0, unclassified = 0;
    if (baseUrl) {
      let base;
      try { base = new URL(baseUrl); } catch (_) { base = null; }
      for (const link of links) {
        try {
          const u = new URL(link.getAttribute("href"), base || "https://example.invalid/");
          if (!/^https?:$/.test(u.protocol)) { unclassified++; continue; }
          if (base && u.origin === base.origin) internal++; else if (base) external++; else unclassified++;
        } catch (_) { unclassified++; }
      }
    }
    findings.push(finding("links", "Links in supplied HTML", links.length ? "PASS" : "REVIEW",
      links.length ? links.length + " anchor links with href detected" + (baseUrl ? "; " + internal + " same-origin, " + external + " external, " + unclassified + " unclassified" : "") : "No anchor links with href found",
      links.length ? (baseUrl ? "This check confirms anchor elements with href values and classifies their URL origins. Link destinations, status codes, redirects, crawlability and anchor-text quality have not been tested." : "Anchor elements with href values were found. Provide a page URL to classify same-origin and external links. Link destinations and quality have not been tested.") : "No anchor links with href were found in the supplied source."));

    const ogTitle = Array.from(doc.querySelectorAll('meta[property="og:title" i]'))
      .map(node => (node.getAttribute("content") || "").trim())
      .find(Boolean) || "";
    const ogDescription = Array.from(doc.querySelectorAll('meta[property="og:description" i]'))
      .map(node => (node.getAttribute("content") || "").trim())
      .find(Boolean) || "";
    findings.push(finding("open-graph", "Open Graph basics", ogTitle && ogDescription ? "PASS" : "REVIEW",
      "og:title: " + (ogTitle || "missing") + " | og:description: " + (ogDescription || "missing"),
      ogTitle && ogDescription ? "Both basic Open Graph title and description values are present." : "Review social sharing metadata; this check looks only for og:title and og:description."));

    const jsonLd = Array.from(doc.querySelectorAll('script[type="application/ld+json" i]'));
    let invalidJsonLd = 0;
    for (const script of jsonLd) {
      try { JSON.parse(script.textContent || ""); } catch (_) { invalidJsonLd++; }
    }
    findings.push(finding("jsonld", "JSON-LD syntax", !jsonLd.length ? "REVIEW" : invalidJsonLd ? "ISSUE" : "PASS",
      jsonLd.length ? jsonLd.length + " JSON-LD block(s); " + invalidJsonLd + " invalid JSON block(s)" : "No JSON-LD script block found",
      !jsonLd.length ? "No JSON-LD block was found. Structured data may use another format, and its absence is not automatically an SEO error." : invalidJsonLd ? "One or more JSON-LD blocks could not be parsed as JSON. Review syntax." : "JSON-LD blocks parsed as JSON. This does not validate schema types, properties, eligibility or Google rich-result requirements."));

    return {
      sourceBytes: bytes,
      pageUrl: baseUrl || "Not supplied",
      title: title || "Untitled document",
      findings,
      limitations: [
        "This report describes only the HTML source supplied by the user; it may differ from the live server response or browser-rendered DOM.",
        "No supplied HTML is uploaded or transmitted. Script execution is disabled and common remote-resource references are neutralized before parsing.",
        "HTTP status, response headers, redirects, robots.txt, JavaScript-rendered content, Google-selected canonical and indexing status are not verified.",
        "Character-count guidance is heuristic, not a fixed Google limit. No ranking score or prediction is generated.",
        "JSON-LD syntax parsing is not full Schema.org or Google structured-data validation."
      ]
    };
  }

  window.MarketLatchHtmlInspector = Object.freeze({
    inspect,
    limits: Object.freeze({ maxSourceBytes: MAX_SOURCE_BYTES })
  });
})();