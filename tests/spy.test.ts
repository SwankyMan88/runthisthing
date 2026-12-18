import assert from "node:assert/strict";
import test from "node:test";
import { withSpy } from "../src/client/spy.ts";

test("the loading rules come before anything in the program", () => {
  for (const start of ["", "<!doctype html>", "<!-- hi --><!doctype html>"]) {
    const html = withSpy(start + "<img src=https://evil.example/x>");
    const meta = html.indexOf('<meta http-equiv="Content-Security-Policy"');
    assert.ok(meta >= 0 && meta < html.indexOf("<script>") && meta < html.indexOf("<img"));
    assert.ok(html.slice(0, meta) === "" || html.slice(0, meta) === "<!doctype html>");
  }
  const rules = withSpy("").match(/content="([^"]+)"/)![1]!;
  assert.match(rules, /^default-src data: blob: https:/);
  assert.doesNotMatch(rules, /\*|https?:(?!\/\/)/); // no wildcards, no "any https site"
});
