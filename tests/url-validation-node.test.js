"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../assets/js/live-checker.js"), "utf8");
const context = { window: {}, URL, TextDecoder, Uint8Array, AbortController, setTimeout, clearTimeout, fetch };
vm.runInNewContext(source, context, { filename: "live-checker.js" });
const validate = context.window.MarketLatchLiveChecker.validateUrl;
const cases = [
  ["https://example.com", true], ["http://fca.com", true], ["http://fdomain.com", true], ["http://fda.example", true],
  ["http://8.8.8.8", true], ["http://[2001:4860:4860::8888]", true], ["http://[::ffff:8.8.8.8]", true],
  ["http://127.0.0.1", false], ["http://127.1", false], ["http://2130706433", false], ["http://0x7f000001", false],
  ["http://localhost", false], ["http://localhost.", false], ["http://evil.localhost", false], ["http://admin.local", false],
  ["http://example.internal", false], ["http://home.arpa", false], ["http://10.0.0.1", false], ["http://172.16.0.1", false],
  ["http://192.168.1.1", false], ["http://169.254.169.254", false], ["http://100.64.0.1", false],
  ["http://192.0.0.1", false], ["http://192.0.2.10", false], ["http://198.18.0.1", false], ["http://203.0.113.9", false],
  ["http://[::1]", false], ["http://[::]", false], ["http://[fc00::1]", false], ["http://[fd12:3456::1]", false],
  ["http://[fe80::1]", false], ["http://[ff02::1]", false], ["http://[::ffff:127.0.0.1]", false],
  ["http://[::ffff:7f00:1]", false], ["http://[::ffff:192.168.1.1]", false], ["http://[2001:db8::1]", false],
  ["javascript:alert(1)", false], ["https://user:pass@example.com", false]
];
let failures = 0;
for (const [input, expected] of cases) {
  const actual = validate(input).ok;
  try { assert.equal(actual, expected, input); process.stdout.write("PASS " + input + "\n"); }
  catch (error) { failures++; process.stderr.write("FAIL " + input + ": expected " + expected + ", got " + actual + "\n"); }
}
if (failures) process.exitCode = 1;
else process.stdout.write("\n" + cases.length + "/" + cases.length + " URL validation tests passed.\n");