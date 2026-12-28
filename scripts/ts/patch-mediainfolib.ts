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

import { existsSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const rootDirPath = resolve(import.meta.dirname, "../../..");
const projectDir = join(rootDirPath, "MediaInfoLib/Project/MSVC2026");
const zlibProject = join(rootDirPath, "zlib/contrib/vstudio/vc18/zlibstat.vcxproj");
const zlibLibrary = String.raw`..\..\..\..\zlib\contrib\vstudio\vc18\Release\zs.lib`;

if (!existsSync(zlibProject)) {
  symlinkSync("zlibstatic.vcxproj", zlibProject, "file");
  console.info(`Created symlink ${zlibProject}`);
}

// Insert the value once, even when the patch is run again on the same checkout.
function prependValue(content: string, marker: string, value: string): string {
  const prefix = `${value};`;
  return content.replaceAll(marker, (match, offset: number) =>
    content.endsWith(prefix, offset) ? match : prefix + match,
  );
}

for (const entry of readdirSync(projectDir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || ![".vcxproj", ".sln", ".slnx"].includes(extname(entry.name))) {
    continue;
  }
  const filePath = join(entry.parentPath, entry.name);
  const content = readFileSync(filePath, "utf8");
  let updated = content.replaceAll("ReleaseWithoutAsm", "Release");
  updated = prependValue(updated, "%(PreprocessorDefinitions)", "_CRT_SECURE_NO_WARNINGS");
  if (filePath === join(projectDir, "Dll/MediaInfoDll.vcxproj")) {
    updated = prependValue(
      updated,
      "%(AdditionalDependencies)</AdditionalDependencies>",
      zlibLibrary,
    );
  }
  if (updated !== content) {
    writeFileSync(filePath, updated);
    console.info(`Patched ${filePath}`);
  } else {
    console.warn(`No changes needed for ${filePath}`);
  }
}
