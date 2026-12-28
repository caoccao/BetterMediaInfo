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

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const rootDirPath = resolve(import.meta.dirname, "../..");

class ChangeVersion {
  private readonly productionVersion: string;
  private readonly snapshotVersion: string;

  constructor(productionVersion: string, snapshotVersion: string) {
    this.productionVersion = productionVersion;
    this.snapshotVersion = snapshotVersion;
  }

  private update(filePath: string, pattern: RegExp, isSnapshot = true) {
    const version = isSnapshot ? this.snapshotVersion : this.productionVersion;
    const sourceFilePath = resolve(rootDirPath, filePath);
    console.info(`Processing ${sourceFilePath}.`);
    const content = readFileSync(sourceFilePath, "utf8");
    const updated = content.replace(pattern, (match, currentVersion: string) => {
      if (currentVersion === version) {
        console.warn(`  Ignored ${match}`);
        return match;
      }
      console.info(`  ${match} => ${version}`);
      return match.replace(currentVersion, version);
    });
    if (updated !== content) {
      writeFileSync(sourceFilePath, updated);
    }
  }

  change() {
    const jsonVersion = /^ {2}"version":\s*"(\d+\.\d+\.\d+)"/gim;
    this.update("package.json", jsonVersion);
    for (const platform of ["linux", "macos", "windows"]) {
      this.update(
        `.github/workflows/${platform}_build.yml`,
        /^\s*BETTER_MEDIA_INFO_VERSION:\s*(\d+\.\d+\.\d+)/gim,
      );
    }
    this.update("src-tauri/Cargo.toml", /^version\s*=\s*"(\d+\.\d+\.\d+)"/gim);
    this.update("src-tauri/tauri.conf.json", jsonVersion);
  }
}

const changeVersion = new ChangeVersion("1.3.0", "1.4.0");
changeVersion.change();
