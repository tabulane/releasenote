export interface CommitEntry {
  hash: string;
  shortHash: string;
  subject: string;
  body: string;
  date: string;
}

export type Category =
  | "added"
  | "changed"
  | "fixed"
  | "removed"
  | "deprecated"
  | "security"
  | "other";

export const CATEGORY_ORDER: Category[] = [
  "added",
  "changed",
  "fixed",
  "removed",
  "deprecated",
  "security",
  "other",
];

export const CATEGORY_TITLES: Record<Category, string> = {
  added: "Added",
  changed: "Changed",
  fixed: "Fixed",
  removed: "Removed",
  deprecated: "Deprecated",
  security: "Security",
  other: "Other",
};

const RECORD_SEP = "\u001e";
const FIELD_SEP = "\u001f";

/** git log format used by the extension: hash, subject, body, date. */
export const GIT_LOG_FORMAT = `%H${FIELD_SEP}%s${FIELD_SEP}%b${FIELD_SEP}%cs${RECORD_SEP}`;

export function parseGitLog(output: string): CommitEntry[] {
  const entries: CommitEntry[] = [];
  for (const record of output.split(RECORD_SEP)) {
    const text = record.replace(/^\r?\n/, "");
    if (!text.trim()) continue;
    const [hash = "", subject = "", body = "", date = ""] = text.split(FIELD_SEP);
    entries.push({
      hash: hash.trim(),
      shortHash: hash.trim().slice(0, 7),
      subject: subject.trim(),
      body: body.trim(),
      date: date.trim(),
    });
  }
  return entries;
}

const CONVENTIONAL = /^([a-z]+)(?:\([^)]*\))?(!)?:\s+(.+)$/i;

export function categorize(entry: CommitEntry): { category: Category; text: string; breaking: boolean } {
  const m = CONVENTIONAL.exec(entry.subject);
  const breakingInBody = /BREAKING[ -]CHANGE:/i.test(entry.body);
  if (!m) {
    return { category: "other", text: entry.subject, breaking: breakingInBody };
  }
  const type = m[1].toLowerCase();
  const breaking = m[2] === "!" || breakingInBody;
  const text = m[3].trim();
  switch (type) {
    case "feat":
    case "feature":
      return { category: "added", text, breaking };
    case "fix":
    case "hotfix":
      return { category: "fixed", text, breaking };
    case "perf":
    case "refactor":
    case "style":
      return { category: "changed", text, breaking };
    case "revert":
      return { category: "changed", text, breaking };
    case "docs":
    case "test":
    case "chore":
    case "build":
    case "ci":
      return { category: "other", text, breaking };
    default:
      return { category: "other", text, breaking };
  }
}

export interface ChangelogOptions {
  version?: string;
  date?: string;
  includeHashes?: boolean;
}

export function renderChangelog(commits: CommitEntry[], options: ChangelogOptions = {}): string {
  const groups = new Map<Category, { text: string; hash: string }[]>();
  for (const category of CATEGORY_ORDER) groups.set(category, []);
  for (const commit of commits) {
    const { category, text, breaking } = categorize(commit);
    const label = breaking ? `**BREAKING** ${text}` : text;
    groups.get(category)?.push({ text: label, hash: commit.shortHash });
  }

  const heading = options.version
    ? `## [${options.version}]${options.date ? ` - ${options.date}` : ""}`
    : "## [Unreleased]";

  const sections: string[] = [heading, ""];
  for (const category of CATEGORY_ORDER) {
    const items = groups.get(category) ?? [];
    if (items.length === 0) continue;
    sections.push(`### ${CATEGORY_TITLES[category]}`, "");
    for (const item of items) {
      sections.push(`- ${item.text}${options.includeHashes ? ` (${item.hash})` : ""}`);
    }
    sections.push("");
  }
  if (commits.length === 0) {
    sections.push("_No commits in this range._", "");
  }
  return sections.join("\n");
}

/** Insert a rendered section into existing CHANGELOG.md content. */
export function insertIntoChangelog(existing: string | undefined, section: string): string {
  const versionHeading = /^## \[/m.exec(section)?.[0];
  void versionHeading;
  if (!existing || !existing.trim()) {
    return `# Changelog\n\nAll notable changes to this project will be documented in this file.\n\n${section}`;
  }
  const lines = existing.split(/\r?\n/);
  // Insert after the first heading line (and its following blank lines),
  // or at the top when there is no heading at all.
  let insertAt = 0;
  const headingIdx = lines.findIndex((l) => /^#\s+/.test(l));
  if (headingIdx >= 0) {
    insertAt = headingIdx + 1;
    while (insertAt < lines.length && lines[insertAt].trim() === "") insertAt++;
  }
  const before = lines.slice(0, insertAt);
  const after = lines.slice(insertAt);
  const middle = section.endsWith("\n") ? section.slice(0, -1) : section;
  return [...before, middle, "", ...after].join("\n");
}
