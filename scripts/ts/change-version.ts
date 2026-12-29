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

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

class ChangeVersion {
  private readonly productionVersion: string;
  private readonly rootDirPath: string;
  private readonly snapshotVersion: string;

  constructor(productionVersion: string, snapshotVersion: string) {
    this.productionVersion = productionVersion;
    this.rootDirPath = resolve(import.meta.dirname, "../..");
    this.snapshotVersion = snapshotVersion;
  }

  private _change(filePath: string, patterns: RegExp[], isSnapshot = true) {
    const sourceFilePath = join(this.rootDirPath, filePath);
    if (!existsSync(sourceFilePath)) {
      console.error(`${sourceFilePath} is not found.`);
      return;
    }
    console.info(`Processing ${sourceFilePath}.`);

    const newVersion = isSnapshot ? this.snapshotVersion : this.productionVersion;
    const currentContent = readFileSync(sourceFilePath, "utf8");
    const positionGroups: Array<{ start: number; end: number }> = [];

    // Collect all positions before editing so version length changes cannot shift later matches.
    for (const pattern of patterns) {
      for (const match of currentContent.matchAll(pattern)) {
        const matchedString = match[0];
        const currentVersion = match.groups?.version;
        if (!currentVersion) {
          continue;
        }
        if (currentVersion === newVersion) {
          console.warn(`  Ignored ${matchedString}`);
          continue;
        }

        console.info(`  ${matchedString} => ${newVersion}`);
        const start = match.index + matchedString.indexOf(currentVersion);
        positionGroups.push({ start, end: start + currentVersion.length });
      }
    }

    if (positionGroups.length === 0) {
      return;
    }

    positionGroups.sort((a, b) => a.start - b.start);
    let newContent = "";
    let lastEnd = 0;
    for (const { start, end } of positionGroups) {
      newContent += currentContent.slice(lastEnd, start) + newVersion;
      lastEnd = end;
    }
    newContent += currentContent.slice(lastEnd);
    writeFileSync(sourceFilePath, newContent);
  }

  change() {
    this._change("package.json", [/^ {2}"version":\s*"(?<version>\d+\.\d+\.\d+)"/gim]);

    this._change(".github/workflows/linux_build.yml", [
      /^\s*BETTER_MEDIA_INFO_VERSION:\s*(?<version>\d+\.\d+\.\d+)/gim,
    ]);
    this._change(".github/workflows/macos_build.yml", [
      /^\s*BETTER_MEDIA_INFO_VERSION:\s*(?<version>\d+\.\d+\.\d+)/gim,
    ]);
    this._change(".github/workflows/windows_build.yml", [
      /^\s*BETTER_MEDIA_INFO_VERSION:\s*(?<version>\d+\.\d+\.\d+)/gim,
    ]);

    this._change("src-tauri/Cargo.toml", [/^version\s*=\s*"(?<version>\d+\.\d+\.\d+)"/gim]);
    this._change("src-tauri/tauri.conf.json", [/^ {2}"version":\s*"(?<version>\d+\.\d+\.\d+)"/gim]);
  }
}

const changeVersion = new ChangeVersion("1.3.0", "1.4.0");
changeVersion.change();
