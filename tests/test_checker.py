import unittest
from unittest.mock import Mock

import requests

from seo_url_checker import (
    DEFAULT_MAX_BYTES,
    DEFAULT_MAX_REDIRECTS,
    check_url,
    normalize_url,
)


class TestNormalizeUrl(unittest.TestCase):
    def test_removes_default_port_and_fragment(self):
        self.assertEqual(
            normalize_url("HTTPS://Example.com:443/path#section"),
            "https://example.com/path",
        )

    def test_preserves_non_default_port(self):
        self.assertEqual(
            normalize_url("https://Example.com:8443/path"),
            "https://example.com:8443/path",
        )

    def test_preserves_ipv6_brackets(self):
        self.assertEqual(
            normalize_url("https://[2001:db8::1]:443/path"),
            "https://[2001:db8::1]/path",
        )

    def test_invalid_port_is_not_silently_normalized(self):
        value = "https://example.com:invalid/path"
        self.assertEqual(normalize_url(value), value)

    def test_query_is_preserved(self):
        self.assertEqual(
            normalize_url("https://Example.com/path?a=1#fragment"),
            "https://example.com/path?a=1",
        )


class TestCheckUrl(unittest.TestCase):
    def make_response(
        self,
        *,
        status=200,
        url="https://example.com/",
        body="",
        headers=None,
        history=None,
        reason="OK",
        chunks=None,
    ):
        response = Mock(spec=requests.Response)
        response.status_code = status
        response.url = url
        response.encoding = "utf-8"
        response.headers = requests.structures.CaseInsensitiveDict(headers or {})
        response.history = history or []
        response.reason = reason
        encoded = body.encode("utf-8") if isinstance(body, str) else body
        response.iter_content.return_value = chunks if chunks is not None else [encoded]
        return response

    def test_default_safety_limits_are_defined(self):
        self.assertEqual(DEFAULT_MAX_BYTES, 2 * 1024 * 1024)
        self.assertEqual(DEFAULT_MAX_REDIRECTS, 10)

    def test_extracts_page_level_signals(self):
        html = """
        <html><head>
          <title>Example page</title>
          <meta name="description" content="A useful description">
          <meta name="robots" content="index, follow">
          <link rel="canonical" href="https://example.com/">
        </head><body>Hello</body></html>
        """
        session = Mock()
        response = self.make_response(
            url="https://example.com/",
            body=html,
            headers={"Content-Type": "text/html; charset=utf-8"},
        )
        session.get.return_value = response

        report = check_url("https://example.com/", session=session)

        self.assertEqual(report["status_code"], 200)
        self.assertEqual(report["title"], "Example page")
        self.assertEqual(report["meta_description"], "A useful description")
        self.assertEqual(report["meta_robots"], ["index", "follow"])
        self.assertEqual(report["canonical_url"], "https://example.com/")
        self.assertTrue(report["canonical_matches_final_url"])
        self.assertEqual(report["response_bytes_read"], len(html.encode("utf-8")))
        session.get.assert_called_once()
        self.assertTrue(session.get.call_args.kwargs["stream"])
        self.assertEqual(session.max_redirects, DEFAULT_MAX_REDIRECTS)
        response.close.assert_called_once()

    def test_detects_multiple_canonicals_and_noindex(self):
        html = """
        <html><head>
          <meta name="robots" content="noindex, nofollow">
          <link rel="canonical" href="/one">
          <link rel="canonical" href="/two">
        </head></html>
        """
        session = Mock()
        session.get.return_value = self.make_response(
            url="https://example.com/final",
            body=html,
            headers={
                "Content-Type": "text/html",
                "X-Robots-Tag": "googlebot: noindex, nofollow",
            },
        )

        report = check_url("https://example.com/start", session=session)

        self.assertEqual(report["canonical_count"], 2)
        self.assertIn("Multiple canonical link elements were found.", report["signals"])
        self.assertIn("noindex", report["meta_robots"])
        self.assertIn("noindex", report["x_robots_tag"])
        self.assertIn(
            "A noindex directive was observed in page or response directives.",
            report["signals"],
        )

    def test_records_redirect_chain_and_http_to_https_upgrade(self):
        redirect = self.make_response(
            status=301,
            url="http://example.com/",
            headers={"Location": "https://example.com/"},
            reason="Moved Permanently",
        )
        session = Mock()
        session.get.return_value = self.make_response(
            url="https://example.com/",
            body="<html><head><title>Example</title></head></html>",
            headers={"Content-Type": "text/html"},
            history=[redirect],
        )

        report = check_url("http://example.com/", session=session)

        self.assertEqual(report["redirect_count"], 1)
        self.assertTrue(report["http_to_https_redirect"])
        self.assertEqual(report["redirect_chain"][0]["status_code"], 301)

    def test_invalid_url_is_reported_without_network_request(self):
        session = Mock()
        for value in ("example.com", "https://", "https://example.com:bad/",
                      "https://user:secret@example.com/", "https://example.com/a b"):
            with self.subTest(value=value):
                report = check_url(value, session=session)
                self.assertIn("error", report)
        session.get.assert_not_called()

    def test_network_failure_is_reported(self):
        session = Mock()
        session.get.side_effect = requests.ConnectionError("offline")

        report = check_url("https://example.com/", session=session)

        self.assertEqual(report["error"], "Request failed: offline")

    def test_response_body_limit_is_enforced_incrementally(self):
        session = Mock()
        response = self.make_response(
            chunks=[b"a" * 8, b"b" * 8],
            headers={"Content-Type": "text/html"},
        )
        session.get.return_value = response

        report = check_url("https://example.com/", max_bytes=10, session=session)

        self.assertIn("exceeded the 10-byte safety limit", report["error"])
        response.close.assert_called_once()

    def test_exact_response_body_limit_is_allowed(self):
        session = Mock()
        response = self.make_response(
            body="<html></html>",
            headers={"Content-Type": "text/html"},
        )
        session.get.return_value = response

        report = check_url(
            "https://example.com/",
            max_bytes=len("<html></html>"),
            session=session,
        )

        self.assertNotIn("error", report)
        self.assertEqual(report["response_bytes_read"], len("<html></html>"))

    def test_non_html_response_skips_html_checks(self):
        session = Mock()
        session.get.return_value = self.make_response(
            body="plain text",
            headers={"Content-Type": "text/plain"},
        )

        report = check_url("https://example.com/file.txt", session=session)

        self.assertFalse(report["is_html"])
        self.assertIsNone(report["title"])
        self.assertTrue(any("not identified as HTML" in x for x in report["signals"]))

    def test_http_error_status_is_reported_as_evidence(self):
        session = Mock()
        session.get.return_value = self.make_response(
            status=404,
            reason="Not Found",
            body="<html><head><title>Missing</title></head></html>",
            headers={"Content-Type": "text/html"},
        )

        report = check_url("https://example.com/missing", session=session)

        self.assertEqual(report["status_code"], 404)
        self.assertIn("The final HTTP response is an error status.", report["signals"])
        self.assertNotIn("error", report)

    def test_redirect_limit_is_configurable(self):
        session = Mock()
        session.get.return_value = self.make_response(
            body="<html></html>",
            headers={"Content-Type": "text/html"},
        )

        check_url("https://example.com/", max_redirects=3, session=session)

        self.assertEqual(session.max_redirects, 3)

    def test_invalid_limits_are_reported(self):
        self.assertIn("error", check_url("https://example.com/", timeout=0))
        self.assertIn("error", check_url("https://example.com/", max_bytes=0))
        self.assertIn("error", check_url("https://example.com/", max_redirects=-1))

    def test_too_many_redirects_is_reported(self):
        session = Mock()
        session.get.side_effect = requests.TooManyRedirects("loop")

        report = check_url("https://example.com/", session=session)

        self.assertEqual(report["error"], "Too many redirects.")


if __name__ == "__main__":
    unittest.main()
