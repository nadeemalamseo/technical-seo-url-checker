(() => {
  "use strict";

  const DEFAULT_TIMEOUT_MS = 15000;
  const MAX_HTML_BYTES = 2 * 1024 * 1024;

  function isPrivateIpv4(hostname) {
    const parts = hostname.split(".");
    if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) return false;
    const octets = parts.map(Number);
    if (octets.some((part) => part < 0 || part > 255)) return false;
    const [a, b, c] = octets;
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 192 && b === 0 && c === 0) ||
      (a === 192 && b === 0 && c === 2) ||
      (a === 192 && b === 88 && c === 99) ||
      (a === 198 && (b === 18 || b === 19)) ||
      (a === 198 && b === 51 && c === 100) ||
      (a === 203 && b === 0 && c === 113);
  }

  function parseIpv6Groups(address) {
    const value = address.toLowerCase();
    if (!/^[0-9a-f:]+$/.test(value) || value.includes(":::")) return null;
    const doubleColon = value.indexOf("::");
    if (doubleColon !== -1 && value.indexOf("::", doubleColon + 2) !== -1) return null;

    const parseSide = (side) => {
      if (!side) return [];
      const parts = side.split(":");
      if (parts.some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;
      return parts.map((part) => parseInt(part, 16));
    };

    if (doubleColon === -1) {
      const groups = parseSide(value);
      return groups && groups.length === 8 ? groups : null;
    }

    const left = parseSide(value.slice(0, doubleColon));
    const right = parseSide(value.slice(doubleColon + 2));
    if (!left || !right || left.length + right.length >= 8) return null;
    return [...left, ...Array(8 - left.length - right.length).fill(0), ...right];
  }

  function isPrivateIpv6(hostname) {
    const address = hostname.replace(/^\[|\]$/g, "");
    const groups = parseIpv6Groups(address);
    if (!groups) return false;

    const allZero = groups.every((part) => part === 0);
    const loopback = groups.slice(0, 7).every((part) => part === 0) && groups[7] === 1;
    if (allZero || loopback) return true;

    // IPv4-mapped and deprecated IPv4-compatible IPv6 literals use the
    // same rejection rules as their embedded IPv4 address.
    const firstFiveZero = groups.slice(0, 5).every((part) => part === 0);
    const mapped = firstFiveZero && groups[5] === 0xffff;
    const compatible = groups.slice(0, 6).every((part) => part === 0);
    if (mapped || compatible) {
      const high = groups[6];
      const low = groups[7];
      const embeddedIpv4 = [high >> 8, high & 255, low >> 8, low & 255].join(".");
      return isPrivateIpv4(embeddedIpv4);
    }

    // Unique-local, link-local, multicast and documentation ranges are not
    // accepted as public destinations by this browser-side validator.
    return (groups[0] & 0xfe00) === 0xfc00 ||
      (groups[0] & 0xffc0) === 0xfe80 ||
      (groups[0] & 0xff00) === 0xff00 ||
      (groups[0] === 0x2001 && groups[1] === 0x0db8);
  }

  function validateUrl(input) {
    const raw = String(input || "").trim();
    if (!raw) return { ok: false, message: "Enter a page URL." };

    let candidate = raw;
    if (!/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(candidate)) candidate = "https://" + candidate;

    let parsed;
    try {
      parsed = new URL(candidate);
    } catch (_) {
      return { ok: false, message: "This URL is not valid. Check the address and try again." };
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, message: "Only HTTP and HTTPS page URLs are supported." };
    }
    if (parsed.username || parsed.password) {
      return { ok: false, message: "URLs containing a username or password are not supported." };
    }

    // WHATWG URL parsing normalizes alternative numeric IPv4 forms before
    // this check, so 127.1, decimal and hexadecimal loopback aliases are caught.
    const hostname = parsed.hostname.toLowerCase();
    const normalizedHostname = hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
    const isIpv6Literal = normalizedHostname.includes(":");
    const isLocalHostname = !isIpv6Literal && (
      normalizedHostname === "localhost" || normalizedHostname.endsWith(".localhost") ||
      normalizedHostname.endsWith(".local") || normalizedHostname.endsWith(".internal") ||
      normalizedHostname === "home.arpa"
    );
    if (!normalizedHostname || isLocalHostname ||
        (isIpv6Literal ? isPrivateIpv6(hostname) : isPrivateIpv4(normalizedHostname))) {
      return { ok: false, message: "Local and private-network addresses are not supported. This tool is not a network scanner." };
    }

    parsed.hash = "";
    return { ok: true, url: parsed.href, protocol: parsed.protocol, hostname: parsed.hostname };
  }

  function classifyFetchError(error, signal, externalSignal) {
    if (externalSignal && externalSignal.aborted) {
      return { kind: "cancelled", message: "The live check was cancelled.", fallback: false };
    }
    if (signal && signal.aborted) {
      return {
        kind: "timeout",
        message: "The request timed out or was cancelled. The browser could not complete the check. You can continue with HTML Inspection."
      };
    }
    return {
      kind: "access_blocked",
      message: "Your browser could not read this page's response. This can happen because of CORS, network, DNS or TLS restrictions. This is not an SEO failure. Continue with HTML Inspection by pasting or selecting the page source."
    };
  }

  async function readHtmlBody(response, maxBytes) {
    const contentType = response.headers.get("content-type") || "";
    if (!/(text\/html|application\/xhtml\+xml)/i.test(contentType)) {
      if (response.body && typeof response.body.cancel === "function") {
        try { await response.body.cancel(); } catch (_) {}
      }
      return { html: null, bytesRead: 0, truncated: false, isHtml: false };
    }

    if (!response.body || typeof response.body.getReader !== "function") {
      return { html: null, bytesRead: 0, truncated: false, isHtml: true, unreadable: true };
    }

    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    let truncated = false;

    try {
      while (true) {
        const item = await reader.read();
        if (item.done) break;
        const chunk = item.value;
        const remaining = maxBytes - total;
        if (chunk.byteLength > remaining) {
          if (remaining > 0) chunks.push(chunk.slice(0, remaining));
          total += Math.max(0, remaining);
          truncated = true;
          try { await reader.cancel("HTML size limit reached"); } catch (_) {}
          break;
        }
        chunks.push(chunk);
        total += chunk.byteLength;
      }
    } finally {
      try { reader.releaseLock(); } catch (_) {}
    }

    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    let charset = "utf-8";
    const charsetMatch = contentType.match(/charset\s*=\s*["']?([^;"'\s]+)/i);
    if (charsetMatch) charset = charsetMatch[1];
    let html;
    try {
      html = new TextDecoder(charset, { fatal: false }).decode(bytes);
    } catch (_) {
      html = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    }

    return { html, bytesRead: total, truncated, isHtml: true };
  }

  async function check(input, options = {}) {
    const validation = validateUrl(input);
    if (!validation.ok) {
      return { ok: false, kind: "invalid_url", message: validation.message, fallback: false };
    }

    const timeoutMs = Number.isFinite(options.timeoutMs)
      ? Math.min(Math.max(options.timeoutMs, 1000), 30000)
      : DEFAULT_TIMEOUT_MS;
    const controller = new AbortController();
    const externalSignal = options.signal || null;
    const forwardAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort();
      else externalSignal.addEventListener("abort", forwardAbort, { once: true });
    }
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(validation.url, {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        redirect: "manual",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal: controller.signal
      });

      if (response.type === "opaqueredirect") {
        return {
          ok: false,
          kind: "redirect_not_exposed",
          message: "The page returned a redirect, but this browser does not expose the cross-origin redirect destination. The tool stopped without following it. Continue with HTML Inspection; the redirect target will be NOT CHECKED.",
          fallback: true,
          redirectObserved: true
        };
      }
      if (response.type === "opaque") {
        return {
          ok: false,
          kind: "opaque_response",
          message: "The browser returned an opaque response that cannot be inspected. Continue with HTML Inspection.",
          fallback: true
        };
      }

      const body = await readHtmlBody(response, MAX_HTML_BYTES);
      const result = {
        ok: true,
        kind: "response_received",
        requestedUrl: validation.url,
        finalUrl: response.url || validation.url,
        status: response.status,
        statusText: response.statusText || "",
        responseOk: response.ok,
        redirected: Boolean(response.redirected) || (response.status >= 300 && response.status < 400),
        redirectLocation: response.headers.get("location"),
        contentType: response.headers.get("content-type") || "Not provided",
        contentLengthHeader: response.headers.get("content-length"),
        bytesRead: body.bytesRead,
        isHtml: body.isHtml,
        html: body.html,
        htmlTruncated: body.truncated,
        htmlUnreadable: Boolean(body.unreadable),
        fallback: false,
        limitations: [
          "Redirects are not followed. The browser may expose a redirect status and Location header for same-origin responses; cross-origin redirect destinations are generally hidden.",
          "Response headers are limited to headers the remote server makes readable through CORS.",
          "This request does not establish search engine indexing decisions or rendered views.",
          "Obvious local/private IP literals are rejected. Browser JavaScript cannot reliably pre-check every DNS hostname or redirect destination for private-network resolution; this tool is not intended for internal network scanning."
        ]
      };

      if (body.isHtml && body.truncated) {
        result.note = "The HTML response exceeded the 2 MiB inspection limit. Only the first 2 MiB were read.";
      } else if (!body.isHtml) {
        result.note = "The response was readable but was not identified as HTML. HTML-based checks are not available for this response.";
      } else if (body.unreadable) {
        result.note = "The response was HTML, but this browser did not expose a readable response stream.";
      }

      return result;
    } catch (error) {
      const classification = classifyFetchError(error, controller.signal, externalSignal);
      return {
        ok: false,
        kind: classification.kind,
        message: classification.message,
        fallback: classification.fallback !== false
      };
    } finally {
      clearTimeout(timeoutId);
      if (externalSignal) externalSignal.removeEventListener("abort", forwardAbort);
    }
  }

  window.MarketLatchLiveChecker = Object.freeze({
    validateUrl,
    check,
    limits: Object.freeze({ timeoutMs: DEFAULT_TIMEOUT_MS, maxHtmlBytes: MAX_HTML_BYTES })
  });
})();
