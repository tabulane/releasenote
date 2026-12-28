import { execFile } from "node:child_process";
import * as vscode from "vscode";
import { GIT_LOG_FORMAT, insertIntoChangelog, parseGitLog, renderChangelog } from "./changelog";
import { LicenseManager } from "./license";

function execGit(cwd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile("git", args, { cwd, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => {
      if (err) reject(err);
      else resolve(stdout);
    });
  });
}

const REF_PATTERN = /^[A-Za-z0-9._\-\/^~]+$/;

export function activate(context: vscode.ExtensionContext): void {
  const license = new LicenseManager(
    {
      get: (key) => context.secrets.get(key),
      store: (key, value) => context.secrets.store(key, value),
      delete: (key) => context.secrets.delete(key),
    },
    () => vscode.workspace.getConfiguration("releasenote").get<string>("gumroadProductId", ""),
    fetch,
    () => vscode.workspace.getConfiguration("releasenote").get<string>("allAccessProductId", "")
  );

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = "releasenote.showLicenseStatus";
  context.subscriptions.push(statusBar);

  const refreshStatusBar = async (): Promise<void> => {
    statusBar.text = (await license.isPro()) ? "$(key) ReleaseNote Pro" : "$(key) ReleaseNote Free";
    statusBar.tooltip = "ReleaseNote license status";
    statusBar.show();
  };
  void refreshStatusBar();
  void license.recheckStored().then(refreshStatusBar, refreshStatusBar);

  const promptUpgrade = async (reason: string): Promise<void> => {
    const purchase = await vscode.window.showWarningMessage(reason, "Buy Pro", "Enter License Key");
    if (purchase === "Buy Pro") {
      await vscode.commands.executeCommand("releasenote.openPurchasePage");
    } else if (purchase === "Enter License Key") {
      await vscode.commands.executeCommand("releasenote.activateLicense");
    }
  };

  const requirePro = async (feature: string): Promise<boolean> => {
    if (await license.isPro()) return true;
    await promptUpgrade(`${feature} is a Pro feature.`);
    return false;
  };

  const workspaceRoot = (): string | undefined =>
    vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

  const latestTag = async (cwd: string): Promise<string | undefined> => {
    try {
      const out = await execGit(cwd, ["describe", "--tags", "--abbrev=0"]);
      const tag = out.trim();
      return tag || undefined;
    } catch {
      return undefined;
    }
  };

  const gitLog = async (cwd: string, range: string) => {
    const args = ["log", `--pretty=format:${GIT_LOG_FORMAT}`];
    if (range) args.push(range);
    const out = await execGit(cwd, args);
    return parseGitLog(out);
  };

  const versionFromTag = (tag: string): string => tag.replace(/^v/, "");

  const buildSection = async (
    cwd: string,
    fromRef: string,
    toRef: string
  ): Promise<{ section: string; version?: string } | undefined> => {
    for (const ref of [fromRef, toRef]) {
      if (ref && !REF_PATTERN.test(ref)) {
        void vscode.window.showErrorMessage(`Invalid git ref: ${ref}`);
        return undefined;
      }
    }
    const range = fromRef && toRef ? `${fromRef}..${toRef}` : fromRef ? `${fromRef}..HEAD` : toRef ? toRef : "";
    let commits;
    try {
      commits = await gitLog(cwd, range);
    } catch (err) {
      void vscode.window.showErrorMessage(
        `git log failed: ${err instanceof Error ? err.message : String(err)}`
      );
      return undefined;
    }
    const version = toRef && toRef !== "HEAD" ? versionFromTag(toRef) : undefined;
    const today = new Date().toISOString().slice(0, 10);
    return {
      section: renderChangelog(commits, { version, date: version ? today : undefined, includeHashes: true }),
      version,
    };
  };

  const openPreview = async (content: string): Promise<void> => {
    const doc = await vscode.workspace.openTextDocument({ content, language: "markdown" });
    await vscode.window.showTextDocument(doc, { preview: true });
  };

  context.subscriptions.push(
    vscode.commands.registerCommand("releasenote.previewAuto", async () => {
      const cwd = workspaceRoot();
      if (!cwd) {
        void vscode.window.showErrorMessage("Open a workspace folder first.");
        return;
      }
      const tag = await latestTag(cwd);
      const built = await buildSection(cwd, tag ?? "", "HEAD");
      if (!built) return;
      await openPreview(
        tag
          ? `# Release notes since ${tag}\n\n${built.section}`
          : `# Release notes (last 50 commits)\n\n${built.section}`
      );
    }),
    vscode.commands.registerCommand("releasenote.previewRange", async () => {
      if (!(await requirePro("Custom range preview"))) return;
      const cwd = workspaceRoot();
      if (!cwd) {
        void vscode.window.showErrorMessage("Open a workspace folder first.");
        return;
      }
      const tag = await latestTag(cwd);
      const fromRef = await vscode.window.showInputBox({
        title: "ReleaseNote",
        prompt: "From ref (tag, branch or commit; empty = from the beginning)",
        value: tag ?? "",
        ignoreFocusOut: true,
      });
      if (fromRef === undefined) return;
      const toRef = await vscode.window.showInputBox({
        title: "ReleaseNote",
        prompt: "To ref (default HEAD; use a tag like v1.2.0 for a version heading)",
        value: "HEAD",
        ignoreFocusOut: true,
      });
      if (toRef === undefined) return;
      const built = await buildSection(cwd, fromRef.trim(), toRef.trim() || "HEAD");
      if (!built) return;
      await openPreview(built.section);
    }),
    vscode.commands.registerCommand("releasenote.writeChangelog", async () => {
      if (!(await requirePro("Writing CHANGELOG.md"))) return;
      const folder = vscode.workspace.workspaceFolders?.[0];
      if (!folder) {
        void vscode.window.showErrorMessage("Open a workspace folder first.");
        return;
      }
      const cwd = folder.uri.fsPath;
      const tag = await latestTag(cwd);
      const versionInput = await vscode.window.showInputBox({
        title: "ReleaseNote",
        prompt: "Version heading for this release (empty = Unreleased)",
        value: "",
        ignoreFocusOut: true,
      });
      if (versionInput === undefined) return;
      const version = versionInput.trim().replace(/^v/, "");
      const range = tag ? `${tag}..HEAD` : "";
      let commits;
      try {
        commits = await gitLog(cwd, range);
      } catch (err) {
        void vscode.window.showErrorMessage(
          `git log failed: ${err instanceof Error ? err.message : String(err)}`
        );
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      const section = renderChangelog(commits, {
        version: version || undefined,
        date: version ? today : undefined,
        includeHashes: true,
      });
      const changelogUri = vscode.Uri.joinPath(folder.uri, "CHANGELOG.md");
      let existing: string | undefined;
      try {
        existing = new TextDecoder().decode(await vscode.workspace.fs.readFile(changelogUri));
      } catch {
        existing = undefined;
      }
      const updated = insertIntoChangelog(existing, section);
      await vscode.workspace.fs.writeFile(changelogUri, new TextEncoder().encode(updated));
      const doc = await vscode.workspace.openTextDocument(changelogUri);
      await vscode.window.showTextDocument(doc);
      void vscode.window.showInformationMessage("CHANGELOG.md updated.");
    }),
    vscode.commands.registerCommand("releasenote.openPurchasePage", async () => {
      const url = vscode.workspace.getConfiguration("releasenote").get<string>("purchaseUrl", "").trim();
      if (!url) {
        void vscode.window.showWarningMessage(
          "The purchase URL is not configured yet. Set releasenote.purchaseUrl (see LAUNCH_CHECKLIST.md)."
        );
        return;
      }
      await vscode.env.openExternal(vscode.Uri.parse(url));
    }),
    vscode.commands.registerCommand("releasenote.activateLicense", async () => {
      const key = await vscode.window.showInputBox({
        title: "ReleaseNote Pro",
        prompt: "Paste the license key from your Gumroad receipt",
        password: true,
        ignoreFocusOut: true,
        validateInput: (value) => (value.trim() ? undefined : "License key is required."),
      });
      if (!key) return;
      const outcome = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: "Verifying license on Gumroad...", cancellable: false },
        () => license.verify(key, true)
      );
      if (outcome.ok) {
        void vscode.window.showInformationMessage("ReleaseNote Pro is activated. Thank you!");
      } else {
        void vscode.window.showErrorMessage(`Activation failed: ${outcome.reason}`);
      }
      await refreshStatusBar();
    }),
    vscode.commands.registerCommand("releasenote.deactivateLicense", async () => {
      await license.deactivate();
      await refreshStatusBar();
      void vscode.window.showInformationMessage("License key removed from this installation.");
    }),
    vscode.commands.registerCommand("releasenote.showLicenseStatus", async () => {
      if (await license.isPro()) {
        const state = await license.getState();
        void vscode.window.showInformationMessage(
          `ReleaseNote Pro is active.${state ? ` Verified at ${state.verifiedAt}.` : ""}`
        );
      } else {
        await promptUpgrade("ReleaseNote is running in Free mode.");
      }
    })
  );
}

export function deactivate(): void {
  // Nothing to dispose manually; SecretStorage persists the license.
}
