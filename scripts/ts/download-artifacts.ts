/*
* Copyright (c) 2024-2027. caoccao.com Sam Cao
* All rights reserved.

* Licensed under the Apache License, Version 2.0 (the "License")
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at

* http://www.apache.org/licenses/LICENSE-2.0

* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/

import { execFileSync } from "node:child_process";
import { mkdir, mkdtempDisposable, open, rename, writeFile } from "node:fs/promises";
import { join, resolve, win32 } from "node:path";
import { parseArgs } from "node:util";
import { ZipFile } from "node:zlib";

// Resolve HEAD in the repository, but extract relative to the caller's directory.
const rootDirPath = resolve(import.meta.dirname, "../..");
const currentDirPath = process.env.INIT_CWD ?? process.cwd();

const HELP = `Download artifacts from the latest GitHub Actions run of each workflow for the
current commit. Files are extracted directly into the output folder. If any run
is unfinished or unsuccessful, nothing is downloaded.

Usage:
  node download-artifacts.ts [options]
  pnpm run download-artifacts [options]

Options:
  -o, --output <folder>  Extract files here. Defaults to the current folder.
                         The folder is created if it does not exist.
  -d, --dry-run          List artifacts without downloading them.
  -h, --help             Show this help and exit.

Requirements:
  git                    Resolve HEAD in the BetterMediaInfo repository.
  gh                     Authenticate the GitHub CLI with 'gh auth login'.

Examples:
  pnpm run download-artifacts
  pnpm run download-artifacts -o /tmp
  pnpm run download-artifacts --output=../../../artifacts
  pnpm run download-artifacts --dry-run`;

function parseOptions() {
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean", short: "d", default: false },
      help: { type: "boolean", short: "h" },
      output: { type: "string", short: "o", multiple: true },
    },
  });
  if (values.help) {
    console.info(HELP);
    process.exit(0);
  }
  if (values.output && values.output.length > 1) {
    throw new Error("Only one output folder is accepted.");
  }
  const output = values.output?.[0] ?? ".";
  if (!output) {
    throw new Error("The output folder cannot be empty.");
  }
  return {
    dryRun: values["dry-run"],
    outputDirPath: resolve(currentDirPath, output),
  };
}

interface WorkflowRun {
  databaseId: number;
  createdAt: string;
  workflowName: string;
  status: string;
  conclusion: string;
  url: string;
}

interface Artifact {
  id: number;
  name: string;
  expired: boolean;
  size_in_bytes: number;
}

function runText(command: string, args: string[]): string {
  return execFileSync(command, args, { cwd: rootDirPath, encoding: "utf8", stdio: "pipe" }).trim();
}

function readableSize(sizeInBytes: number): string {
  return `${(sizeInBytes / 1024 / 1024).toFixed(1)}MB`;
}

/** Returns the latest run per workflow for the given commit. */
function getLatestRuns(commit: string): WorkflowRun[] {
  const runs: WorkflowRun[] = JSON.parse(
    runText("gh", [
      "run",
      "list",
      "--commit",
      commit,
      "--limit",
      "100",
      "--json",
      "databaseId,createdAt,workflowName,status,conclusion,url",
    ]),
  );
  const latestRunMap = new Map<string, WorkflowRun>();
  for (const run of runs) {
    const latest = latestRunMap.get(run.workflowName);
    if (
      !latest ||
      run.createdAt > latest.createdAt ||
      (run.createdAt === latest.createdAt && run.databaseId > latest.databaseId)
    ) {
      latestRunMap.set(run.workflowName, run);
    }
  }
  return [...latestRunMap.values()].sort((a, b) => a.workflowName.localeCompare(b.workflowName));
}

function assertRunsAreSuccessful(runs: WorkflowRun[]) {
  const errors: string[] = [];
  for (const run of runs) {
    if (run.status !== "completed") {
      errors.push(`  ${run.workflowName} is not finished (${run.status}). ${run.url}`);
    } else if (run.conclusion !== "success") {
      errors.push(`  ${run.workflowName} is not successful (${run.conclusion}). ${run.url}`);
    }
  }
  if (errors.length) {
    throw new Error(
      `The artifacts are not downloaded because of the following workflow(s).\n${errors.join("\n")}`,
    );
  }
}

function getArtifacts(repository: string, runId: number): Artifact[] {
  const { artifacts } = JSON.parse(
    runText("gh", ["api", `repos/${repository}/actions/runs/${runId}/artifacts?per_page=100`]),
  );
  return artifacts;
}

async function downloadArtifact(repository: string, artifactId: number, outputDirPath: string) {
  await using temp = await mkdtempDisposable(join(outputDirPath, ".bettermi-"));
  const zipPath = join(temp.path, "artifact.zip");
  // Send the archive straight to disk without buffering the command's output.
  {
    await using file = await open(zipPath, "w");
    execFileSync("gh", ["api", `repos/${repository}/actions/artifacts/${artifactId}/zip`], {
      cwd: rootDirPath,
      stdio: ["ignore", file.fd, "inherit"],
    });
  }

  const zip = ZipFile.openSync(zipPath);
  let fileCount = 0;
  try {
    for (const entry of zip.valuesSync()) {
      if (!entry.isFile) {
        continue;
      }
      // Flatten both Windows and POSIX paths and publish only verified files.
      const name = win32.basename(entry.name);
      if (!name || name === "." || name === ".." || name.includes(":")) {
        throw new Error(`Invalid artifact file name: ${entry.name}`);
      }
      const stagingPath = join(temp.path, "entry");
      await writeFile(stagingPath, entry.contentIterator());
      await rename(stagingPath, join(outputDirPath, name));
      console.info(`    ${name}`);
      fileCount++;
    }
  } finally {
    zip.closeSync();
  }
  return fileCount;
}

async function main() {
  const { dryRun, outputDirPath } = parseOptions();
  const repository = runText("gh", [
    "repo",
    "view",
    "--json",
    "nameWithOwner",
    "--jq",
    ".nameWithOwner",
  ]);
  const commit = runText("git", ["rev-parse", "HEAD"]);
  console.info(`Repository: ${repository}`);
  console.info(`Commit: ${commit}`);
  console.info(`Output: ${outputDirPath}`);
  const workflowRuns = getLatestRuns(commit);
  if (workflowRuns.length === 0) {
    throw new Error(`There is no run for commit ${commit}.`);
  }
  assertRunsAreSuccessful(workflowRuns);
  if (!dryRun) {
    await mkdir(outputDirPath, { recursive: true });
  }
  let artifactCount = 0;
  let artifactSize = 0;
  let fileCount = 0;
  for (const workflowRun of workflowRuns) {
    console.info(
      `\n${workflowRun.workflowName} (run ${workflowRun.databaseId}, ${workflowRun.createdAt})`,
    );
    const artifacts = getArtifacts(repository, workflowRun.databaseId);
    if (artifacts.length === 0) {
      console.warn("  There is no artifact.");
    }
    for (const artifact of artifacts) {
      if (artifact.expired) {
        console.warn(`  Skipped expired ${artifact.name}.`);
        continue;
      }
      artifactCount++;
      artifactSize += artifact.size_in_bytes;
      const description = `${artifact.name} (${readableSize(artifact.size_in_bytes)})`;
      if (dryRun) {
        console.info(`  ${description}`);
        continue;
      }
      console.info(`  Downloading ${description}.`);
      fileCount += await downloadArtifact(repository, artifact.id, outputDirPath);
    }
  }
  if (dryRun) {
    console.info(
      `\n${artifactCount} artifact(s) (${readableSize(artifactSize)}) to be downloaded to ${outputDirPath}.`,
    );
  } else {
    console.info(`\nExtracted ${fileCount} file(s) to ${outputDirPath}.`);
  }
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
