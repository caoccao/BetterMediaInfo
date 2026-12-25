/*
* Copyright (c) 2024-2027. caoccao.com Sam Cao
* All rights reserved.

* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at

* http://www.apache.org/licenses/LICENSE-2.0

* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/

use std::env;
use std::path::Path;

struct ExternalLib {
  is_static: bool,
  file_name: String,
  lib_name: String,
  source_path: String,
}

impl ExternalLib {
  fn link(&self, root_path: &Path) {
    let lib_path = root_path.join(self.source_path.as_str());
    println!("cargo:rerun-if-changed={}", lib_path.join(&self.file_name).display());
    if self.is_static {
      println!("cargo::warning=Search static lib at {}", lib_path.to_str().unwrap());
      println!("cargo:rustc-link-search=native={}", lib_path.to_str().unwrap());
      println!("cargo::warning=Static link {}", self.lib_name);
      println!("cargo::rustc-link-lib=static:+whole-archive={}", self.lib_name);
    } else {
      println!("cargo::warning=Search dynamic lib at {}", lib_path.to_str().unwrap());
      println!("cargo:rustc-link-search={}", lib_path.to_str().unwrap());
      println!("cargo::warning=Dynamic link {}", self.lib_name);
      println!("cargo:rustc-link-lib={}", self.lib_name);
    }
  }
}

#[cfg(windows)]
fn deploy_dlls(root_path: &Path, media_info: &ExternalLib) {
  use std::path::PathBuf;

  // Cargo 1.100 added a directory below <profile>/build. Locate that boundary
  // instead of assuming a fixed number of parents between OUT_DIR and the executable.
  let out_dir = PathBuf::from(env::var_os("OUT_DIR").unwrap());
  let profile_dir = out_dir
    .ancestors()
    .find(|dir| dir.ends_with("build"))
    .and_then(Path::parent)
    .expect("Expected OUT_DIR under the Cargo profile's build directory");
  let system32 = PathBuf::from(env::var_os("SystemRoot").unwrap()).join("System32");
  let media_info_dll = root_path.join(&media_info.source_path).join(&media_info.file_name);
  for source in [
    media_info_dll,
    system32.join("msvcp140.dll"),
    system32.join("vcruntime140.dll"),
    system32.join("vcruntime140_1.dll"),
  ] {
    let target = profile_dir.join(source.file_name().unwrap());
    if let Ok(existing) = target.metadata()
      && existing.modified().unwrap() == source.metadata().unwrap().modified().unwrap()
    {
      continue;
    }
    std::fs::copy(&source, &target)
      .unwrap_or_else(|err| panic!("Failed to copy {} to {}: {err}", source.display(), target.display()));
  }
}

fn main() {
  let cargo_manifest_dir = env::var("CARGO_MANIFEST_DIR").unwrap();
  let better_media_info_path = Path::new(cargo_manifest_dir.as_str());
  let root_path = better_media_info_path.parent().unwrap().parent().unwrap();

  #[cfg(not(target_os = "windows"))]
  {
    let z_lib = ExternalLib {
      is_static: true,
      file_name: "libz.a".to_owned(),
      lib_name: "z".to_owned(),
      source_path: "zlib".to_owned(),
    };
    z_lib.link(root_path);

    let zen_lib = ExternalLib {
      is_static: true,
      file_name: "libzen.a".to_owned(),
      lib_name: "zen".to_owned(),
      source_path: "ZenLib/Project/GNU/Library/.libs".to_owned(),
    };
    zen_lib.link(root_path);

    // MediaInfoLib uses Brotli to read compressed JPEG XL boxes.
    for name in ["brotlidec", "brotlicommon"] {
      ExternalLib {
        is_static: true,
        file_name: format!("lib{name}.a"),
        lib_name: name.to_owned(),
        source_path: "brotli/build".to_owned(),
      }
      .link(root_path);
    }
  }

  #[cfg(target_os = "linux")]
  println!("cargo:rustc-link-lib=stdc++");

  #[cfg(target_os = "macos")]
  println!("cargo:rustc-link-lib=c++");

  let media_info_lib = if cfg!(windows) {
    ExternalLib {
      is_static: false,
      file_name: "MediaInfo.dll".to_owned(),
      lib_name: "MediaInfo".to_owned(),
      source_path: "MediaInfoLib\\Project\\MSVC2026\\x64\\Release".to_owned(),
    }
  } else {
    ExternalLib {
      is_static: true,
      file_name: "libmediainfo.a".to_owned(),
      lib_name: "mediainfo".to_owned(),
      source_path: "MediaInfoLib/Project/GNU/Library/.libs".to_owned(),
    }
  };

  media_info_lib.link(root_path);
  #[cfg(windows)]
  deploy_dlls(root_path, &media_info_lib);

  tauri_build::build()
}
