import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  categorize,
  insertIntoChangelog,
  parseGitLog,
  renderChangelog,
  type CommitEntry,
} from "../changelog";

const FIELD = "\u001f";
const RECORD = "\u001e";

function logOutput(entries: [string, string, string, string][]): string {
  return entries.map(([h, s, b, d]) => [h, s, b, d].join(FIELD)).join(RECORD) + RECORD;
}

test("parses git log records", () => {
  const commits = parseGitLog(
    logOutput([
      ["abc1234567", "feat: add export", "body text", "2026-12-26"],
      ["def7654321", "fix: null check", "", "2026-12-25"],
    ])
  );
  assert.equal(commits.length, 2);
  assert.equal(commits[0].shortHash, "abc1234");
  assert.equal(commits[0].date, "2026-12-26");
  assert.equal(commits[0].body, "body text");
});

test("categorizes conventional commits and breaking changes", () => {
  const mk = (subject: string, body = ""): CommitEntry => ({
    hash: "0123456789abcdef",
    shortHash: "0123456",
    subject,
    body,
    date: "2026-12-26",
  });
  assert.deepEqual(categorize(mk("feat(ui): add dark mode")), {
    category: "added",
    text: "add dark mode",
    breaking: false,
  });
  assert.equal(categorize(mk("fix: crash on empty input")).category, "fixed");
  assert.equal(categorize(mk("feat!: drop Node 16")).breaking, true);
  assert.equal(
    categorize(mk("refactor: internal cleanup", "BREAKING CHANGE: config format changed")).breaking,
    true
  );
  assert.equal(categorize(mk("random commit subject")).category, "other");
  assert.equal(categorize(mk("chore: bump deps")).category, "other");
});

test("renders a Keep a Changelog section with version and date", () => {
  const commits = parseGitLog(
    logOutput([
      ["aa1111111", "feat: new export", "", "2026-12-26"],
      ["bb2222222", "fix(api): handle timeout", "", "2026-12-25"],
    ])
  );
  const md = renderChangelog(commits, { version: "1.2.0", date: "2026-12-27", includeHashes: true });
  assert.match(md, /^## \[1\.2\.0\] - 2026-12-27/m);
  assert.match(md, /### Added\n\n- new export \(aa11111\)/);
  assert.match(md, /### Fixed\n\n- handle timeout \(bb22222\)/);
});

test("renders Unreleased heading and empty-range note", () => {
  const md = renderChangelog([]);
  assert.match(md, /^## \[Unreleased\]/m);
  assert.match(md, /No commits in this range/);
});

test("inserts a section into an existing changelog after the title", () => {
  const existing = "# Changelog\n\n## [1.0.0] - 2026-01-01\n\n- old entry\n";
  const section = "## [1.1.0] - 2026-12-27\n\n### Added\n\n- new thing\n";
  const out = insertIntoChangelog(existing, section);
  const idxNew = out.indexOf("1.1.0");
  const idxOld = out.indexOf("1.0.0");
  assert.ok(idxNew > 0 && idxNew < idxOld);
  assert.ok(out.startsWith("# Changelog"));
});

test("creates a fresh changelog when none exists", () => {
  const out = insertIntoChangelog(undefined, "## [Unreleased]\n");
  assert.match(out, /^# Changelog/);
  assert.match(out, /## \[Unreleased\]/);
});
