# Development

Install Node.js 26 and pnpm 11. The [artifact downloader](#typescript-tools) uses the built-in ZIP API introduced in Node.js 26.8.

## Build MediaInfoLib

* Clone the following projects to the same directory.
* Start each command block in that parent directory. The revisions below match the CI workflows.

```sh
git clone https://github.com/caoccao/BetterMediaInfo.git
git clone https://github.com/MediaArea/MediaInfoLib.git
git -C MediaInfoLib checkout v26.12
git clone https://github.com/MediaArea/ZenLib.git
git -C ZenLib checkout v0.4.42
git clone https://github.com/MediaArea/brotli.git
git -C brotli checkout 3c83ba5d4ce8092df048444e2d74a6d104986623
```

### Build MediaInfoLib for Linux

* Upgrade Ubuntu 24.04.

```sh
sudo apt-get update
sudo apt-get install -y build-essential cmake autoconf automake libtool pkg-config zlib1g-dev librsvg2-dev
sudo apt-get install -y libsoup-3.0-dev libjavascriptcoregtk-4.1-dev libwebkit2gtk-4.1-dev
```

* Download zlib.

```sh
curl -fL -o zlib.tar.gz https://github.com/madler/zlib/releases/download/v1.3.2/zlib-1.3.2.tar.gz
tar -xzvf zlib.tar.gz
mv zlib-1.3.2 zlib
rm zlib.tar.gz
```

* Build zlib.

```sh
cd zlib
./configure --static
make -j `nproc`
```

* Build the static Brotli decoder and common library for compressed JPEG XL metadata.

```sh
cmake -S brotli -B brotli/build -DBUILD_SHARED_LIBS=OFF -DBROTLI_BUILD_TOOLS=OFF
cmake --build brotli/build --target brotlidec --parallel 4
```

* Build ZenLib.

```sh
cd ZenLib/Project/GNU/Library
./autogen.sh
./configure --enable-static
make -j `nproc`
```

* Build MediaInfoLib.

```sh
cd MediaInfoLib/Project/GNU/Library
./autogen.sh
BROTLI_CFLAGS="-I$PWD/../../../../brotli/c/include" \
BROTLI_LIBS="-L$PWD/../../../../brotli/build -lbrotlidec -lbrotlicommon" \
./configure --enable-static --with-brotli
make -j `nproc`
```

### Build MediaInfoLib for MacOS

* Install XCode.
* Install autoconf automake libtool pkg-config zlib wxwidgets.

```sh
brew install autoconf automake libtool pkg-config zlib wxwidgets
brew install cmake coreutils
```

* Download zlib.

```sh
curl -fL -o zlib.tar.gz https://github.com/madler/zlib/releases/download/v1.3.2/zlib-1.3.2.tar.gz
tar -xzvf zlib.tar.gz
mv zlib-1.3.2 zlib
rm zlib.tar.gz
```

* Build zlib.

```sh
cd zlib
./configure --static
make -j `nproc`
```

* Build the static Brotli decoder and common library for compressed JPEG XL metadata.

```sh
cmake -S brotli -B brotli/build -DBUILD_SHARED_LIBS=OFF -DBROTLI_BUILD_TOOLS=OFF
cmake --build brotli/build --target brotlidec --parallel 4
```

* Build ZenLib.

```sh
cd ZenLib/Project/GNU/Library
./autogen.sh
./configure --enable-static
make -j `nproc`
```

* Build MediaInfoLib.

```sh
cd MediaInfoLib/Project/GNU/Library
./autogen.sh
BROTLI_CFLAGS="-I$PWD/../../../../brotli/c/include" \
BROTLI_LIBS="-L$PWD/../../../../brotli/build -lbrotlidec -lbrotlicommon" \
./configure --enable-static --with-brotli
make -j `nproc`
```

### Build MediaInfoLib for Windows

* Download zlib.

```sh
curl -fL -o zlib.zip https://github.com/madler/zlib/releases/download/v1.3.2/zlib132.zip
7z x zlib.zip
move zlib-1.3.2 zlib
del zlib.zip
```

* Build zlib.

```sh
cd zlib
cmake -G "Visual Studio 18 2026" -A x64 -S . -B contrib/vstudio/vc18
cmake --build contrib/vstudio/vc18 --config Release
```

* Patch MediaInfoLib to work with cmake-built zlib.

```sh
cd BetterMediaInfo/scripts/ts
pnpm install --frozen-lockfile
pnpm run patch
```

* Build MediaInfoLib in Visual Studio 2026.
  The solution builds ZenLib, `brotlicommon`, and `brotlidec` from the sibling checkouts and links them into `MediaInfo.dll`.

```sh
cd MediaInfoLib\Project\MSVC2026
msbuild MediaInfoLib.slnx -t:rebuild -verbosity:diag -property:Configuration=Release -property:Platform=x64
```

## TypeScript Tools

[`scripts/ts`](../scripts/ts) is a standalone pnpm project. From the parent directory of the checkouts, install the development dependencies and check the scripts.

```sh
cd BetterMediaInfo/scripts/ts
pnpm install --frozen-lockfile
pnpm run check
```

Use `pnpm run format` to format the scripts with Biome. Run the following commands from `scripts/ts`.

* `pnpm run change-version` updates the app manifests and build workflows using the versions in [change-version.ts](../scripts/ts/change-version.ts).
* `pnpm run patch` patches the sibling MediaInfoLib and zlib projects for the Windows build.
* `pnpm run download-artifacts --dry-run` lists the artifacts for the current commit. Use `pnpm run download-artifacts -o <folder>` to extract them. This requires Git and an authenticated GitHub CLI (`gh auth login`).

You can also run each TypeScript file directly with Node.js, for example `node download-artifacts.ts --help`. Only formatting and type checking require development dependencies.

## Generate bindings.rs on Windows

This step is optional because the generated `bindings.rs` is broken. `bindings.rs` is for reference only.

* Install `bindgen-cli`.

```sh
cargo install bindgen-cli
```

* Generate `bindings.rs`.

```sh
cd BetterMediaInfo
set LIBCLANG_PATH=C:\Program Files\Microsoft Visual Studio\18\Enterprise\VC\Tools\Llvm\x64\bin\libclang.dll
bindgen ^
  --allowlist-item "MediaInfo\w+" ^
  -o src-tauri\src\bindings.rs ^
  ..\MediaInfoLib\Source\MediaInfoDLL\MediaInfoDLL.h
```

* Add the following code to the top of `bindings.rs` to mute the warnings.

```rust
#![allow(non_camel_case_types, non_upper_case_globals, nonstandard_style, dead_code, unused_imports)]
```

## Logging

### Turn on Debug Log on Windows

```sh
set RUST_LOG=debug
```

## Build Tauri

Install [rustup](https://rustup.rs/). The app and CI use Rust 1.101.0, pinned in [src-tauri/rust-toolchain.toml](../src-tauri/rust-toolchain.toml). Run Cargo commands from `BetterMediaInfo/src-tauri` so rustup selects that toolchain.

On Windows, run the [DLL copy step](#build-nsis-installer) before `pnpm tauri build` to refresh the installer resources.

```sh
cd BetterMediaInfo
pnpm install
pnpm tauri dev
pnpm tauri build
```

Open About to verify that the loaded MediaInfoLib version is 26.12.

## Build Installers

### Build NSIS Installer

* Run the commands as follows.

```sh
node BetterMediaInfo\src-tauri\scripts\copy_dlls.cjs
```

## Config File Location

The config file `BetterMediaInfo.json` is resolved at runtime based on the platform and how the app is launched:

* **Linux**: `$XDG_CONFIG_HOME/BetterMediaInfo/BetterMediaInfo.json` if `XDG_CONFIG_HOME` is set; otherwise `$HOME/.config/BetterMediaInfo/BetterMediaInfo.json`.
* **macOS**: `$HOME/Library/Application Support/BetterMediaInfo/BetterMediaInfo.json`.
* **Windows**:
  * If the executable lives under `%LOCALAPPDATA%`, `%ProgramFiles%`, or `%ProgramFiles(x86)%` (i.e. the app is installed), the config is stored in `%APPDATA%\BetterMediaInfo\BetterMediaInfo.json`.
  * Otherwise (development mode), the config is stored next to the executable (current behavior).

The config directory is created automatically on first launch if it doesn't exist.

## UI

* [React 19](https://react.dev/)
* [TypeScript](https://www.typescriptlang.org/)
* [Material-UI (MUI) v7](https://mui.com/)
* [MUI X Data Grid](https://mui.com/x/react-data-grid/)
* [Emotion](https://emotion.sh/)
* [Monaco Editor](https://microsoft.github.io/monaco-editor/)
* [Zustand](https://zustand.docs.pmnd.rs/)
* [react-i18next](https://react.i18next.com/)
* [Vite](https://vite.dev/)
* [Tauri v2](https://tauri.app/)
