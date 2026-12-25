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

#![allow(
  non_camel_case_types,
  non_upper_case_globals,
  nonstandard_style,
  dead_code,
  unused_imports
)]

use anyhow::{Result, anyhow};
use serde::{Deserialize, Serialize};
use std::os::raw;
use std::path::{Path, PathBuf};
use std::sync::LazyLock;
use widestring::{WideCStr, WideCString};

use crate::locale;

type mi_kind = raw::c_int;
type mi_void = raw::c_void;
#[cfg(target_os = "windows")]
type mi_wchar = u16;
#[cfg(not(target_os = "windows"))]
type mi_wchar = u32;

const DEFAULT_OPTION_VALUE: &str = "";

/// One-time, process-wide MediaInfoLib setup. `MediaInfo::new()` forces it, so it
/// finishes before any handle exists that could open or query a file.
///
/// Each call here changes MediaInfoLib global state that other handles read without
/// a lock, so none of them may run while another thread is parsing a file:
/// - `CharSet` and `setlocale_LC_CTYPE` write a static flag, the C runtime locale,
///   and an output buffer that all handles share.
/// - `Info_Parameters` rebuilds the global parameter tables and resets the language
///   table. `MediaInfo_Open` and `MediaInfo_Get` hold unlocked references into those
///   tables, so rebuilding them while another file is parsing frees memory that
///   thread is still reading.
///
/// The locale comes from the OS (see `locale::detect_ctype_locale`). The
/// `Info_Parameters` text is cached here so nothing needs to request it again.
static INFO_PARAMETERS: LazyLock<String> = LazyLock::new(|| {
  let media_info = MediaInfo::new_handle();
  media_info
    .setOption(MediaInfoSetOption::CharSet, "UTF-8")
    .expect("Failed to set charset to utf-8.");
  if let Some(locale) = locale::detect_ctype_locale() {
    media_info
      .setOption(MediaInfoSetOption::Locale, &locale)
      .expect("Failed to set locale.");
  }
  media_info
    .getOption(MediaInfoGetOption::InfoParameters)
    .expect("Failed to get info parameters.")
});

/// The `Info_Parameters` text MediaInfoLib produced during the one-time setup.
pub fn get_info_parameters() -> &'static str {
  INFO_PARAMETERS.as_str()
}

unsafe extern "C" {
  fn MediaInfo_New() -> *mut mi_void;
  fn MediaInfo_Close(handle: *mut mi_void);
  fn MediaInfo_Count_Get(handle: *mut mi_void, stream_kind: mi_kind, stream_number: usize) -> usize;
  fn MediaInfo_Delete(handle: *mut mi_void);
  fn MediaInfo_Get(
    handle: *mut mi_void,
    stream_kind: mi_kind,
    stream_number: usize,
    parameter: *const mi_wchar,
    info_kind: mi_kind,
    search_kind: mi_kind,
  ) -> *const mi_wchar;
  fn MediaInfo_Inform(handle: *mut mi_void, reserved: usize) -> *const mi_wchar;
  fn MediaInfo_Open(handle: *mut mi_void, path: *const mi_wchar) -> usize;
  fn MediaInfo_Option(handle: *mut mi_void, option: *const mi_wchar, value: *const mi_wchar) -> *const mi_wchar;
}

/// # Safety
/// A non-null pointer must refer to a NUL-terminated MediaInfoLib string
/// that stays valid until the conversion completes.
unsafe fn from_wchars(pointer: *const mi_wchar) -> String {
  if pointer.is_null() {
    return String::new();
  }
  // Borrow the handle's output buffer only until the next MediaInfoLib call.
  unsafe { WideCStr::from_ptr_str(pointer) }.to_string_lossy()
}

/// Converts `s` to the NUL-terminated wide string MediaInfoLib expects. On Linux and
/// macOS, MediaInfoLib turns paths back into bytes with the C runtime locale, which
/// `INFO_PARAMETERS` sets to a UTF-8 one, so no per-OS re-encoding is needed here.
fn to_wchars(s: &str) -> Vec<mi_wchar> {
  WideCString::from_str_truncate(s).into_vec_with_nul()
}

#[derive(Debug, Clone, Copy)]
pub enum MediaInfoGetOption {
  CompleteGet,
  InfoCodecs,
  InfoParameters,
  InfoVersion,
}

impl MediaInfoGetOption {
  pub fn as_str(&self) -> &'static str {
    match self {
      Self::CompleteGet => "Complete_Get",
      Self::InfoCodecs => "Info_Codecs",
      Self::InfoParameters => "Info_Parameters",
      Self::InfoVersion => "Info_Version",
    }
  }
}

#[derive(Debug, Clone, Copy)]
pub enum MediaInfoSetOption {
  CharSet,
  Complete,
  Locale,
}

impl MediaInfoSetOption {
  pub fn as_str(&self) -> &'static str {
    match self {
      Self::CharSet => "CharSet",
      Self::Complete => "Complete",
      Self::Locale => "setlocale_LC_CTYPE",
    }
  }
}

#[derive(Debug, Clone, Copy, Eq, Hash, PartialEq, PartialOrd, Ord, Deserialize, Serialize)]
pub enum MediaInfoStreamKind {
  General = 0,
  Video,
  Audio,
  Text,
  Other,
  Image,
  Menu,
  Max,
}

impl MediaInfoStreamKind {
  pub fn get_name(&self) -> &str {
    match self {
      Self::General => "General",
      Self::Video => "Video",
      Self::Audio => "Audio",
      Self::Text => "Text",
      Self::Other => "Other",
      Self::Image => "Image",
      Self::Menu => "Menu",
      Self::Max => "Max",
    }
  }

  pub fn parse(text: &str) -> Self {
    match text {
      "General" => Self::General,
      "Video" => Self::Video,
      "Audio" => Self::Audio,
      "Text" => Self::Text,
      "Other" => Self::Other,
      "Image" => Self::Image,
      "Menu" => Self::Menu,
      _ => Self::Max,
    }
  }

  pub fn values() -> &'static [MediaInfoStreamKind] {
    &[
      Self::General,
      Self::Video,
      Self::Audio,
      Self::Text,
      Self::Other,
      Self::Image,
      Self::Menu,
      Self::Max,
    ]
  }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum MediaInfoPropertyKind {
  Name = 0,
  Text,
  Measure,
  Options,
  NameText,
  MeasureText,
  Info,
  HowTo,
  Max,
}

impl MediaInfoPropertyKind {
  pub fn get_name(&self) -> &str {
    match self {
      Self::Name => "Name",
      Self::Text => "Text",
      Self::Measure => "Measure",
      Self::Options => "Options",
      Self::NameText => "NameText",
      Self::MeasureText => "MeasureText",
      Self::Info => "Info",
      Self::HowTo => "HowTo",
      Self::Max => "Max",
    }
  }

  pub fn values() -> &'static [MediaInfoPropertyKind] {
    &[
      Self::Name,
      Self::Text,
      Self::Measure,
      Self::Options,
      Self::NameText,
      Self::MeasureText,
      Self::Info,
      Self::HowTo,
      Self::Max,
    ]
  }
}

#[derive(Debug)]
pub struct MediaInfo {
  handle: *mut mi_void,
}

impl MediaInfo {
  pub fn get(
    &self,
    stream_kind: MediaInfoStreamKind,
    stream_number: usize,
    parameter: &str,
    info_kind: MediaInfoPropertyKind,
    search_kind: MediaInfoPropertyKind,
  ) -> Result<String> {
    log::debug!(
      "MediaInfo::get({}, {}, \"{}\", {}, {})",
      stream_kind.get_name(),
      stream_number,
      parameter,
      info_kind.get_name(),
      search_kind.get_name(),
    );
    let parameter = to_wchars(parameter);
    let result = unsafe {
      MediaInfo_Get(
        self.handle,
        stream_kind as mi_kind,
        stream_number,
        parameter.as_ptr(),
        info_kind as mi_kind,
        search_kind as mi_kind,
      )
    };
    Ok(unsafe { from_wchars(result) })
  }

  pub fn getCountByStreamKind(&self, stream_kind: MediaInfoStreamKind) -> usize {
    log::debug!("MediaInfo::getCountByStreamKind({})", stream_kind.get_name());
    unsafe { MediaInfo_Count_Get(self.handle, stream_kind as mi_kind, usize::MAX) }
  }

  pub fn getInformation(&self) -> String {
    log::debug!("MediaInfo::getInformation()");
    unsafe { from_wchars(MediaInfo_Inform(self.handle, 0)) }
  }

  pub fn getOption(&self, option: MediaInfoGetOption) -> Result<String> {
    let option = option.as_str();
    log::debug!("MediaInfo::getOption(\"{}\")", option);
    let option = to_wchars(option);
    let value = to_wchars(DEFAULT_OPTION_VALUE);
    let result = unsafe { MediaInfo_Option(self.handle, option.as_ptr(), value.as_ptr()) };
    Ok(unsafe { from_wchars(result) })
  }

  pub fn new() -> Self {
    LazyLock::force(&INFO_PARAMETERS);
    Self::new_handle()
  }

  /// Creates a handle without forcing the global setup. Only the setup itself may
  /// call this; everything else goes through `new()`.
  fn new_handle() -> Self {
    log::debug!("MediaInfo::new()");
    Self {
      handle: unsafe { MediaInfo_New() },
    }
  }

  pub fn open(&self, path: &Path) -> Result<usize> {
    if let Some(path) = path.to_str() {
      log::debug!("MediaInfo::open(\"{}\")", path);
      let path = to_wchars(path);
      let error_code = unsafe { MediaInfo_Open(self.handle, path.as_ptr()) };
      Ok(error_code)
    } else {
      log::error!("MediaInfo::open()");
      Err(anyhow!("Failed to convert file path to string in MediaInfo::open()."))
    }
  }

  pub fn setOption(&self, option: MediaInfoSetOption, value: &str) -> Result<String> {
    let option_string = option.as_str();
    log::debug!("MediaInfo::setOption(\"{}\", \"{}\")", option_string, value);
    let option = to_wchars(option_string);
    let value = to_wchars(value);
    let result = unsafe { MediaInfo_Option(self.handle, option.as_ptr(), value.as_ptr()) };
    Ok(unsafe { from_wchars(result) })
  }
}

impl Default for MediaInfo {
  fn default() -> Self {
    Self::new()
  }
}

impl Drop for MediaInfo {
  fn drop(&mut self) {
    log::debug!("MediaInfo::drop()");
    unsafe {
      MediaInfo_Delete(self.handle);
    }
  }
}

#[derive(Debug)]
pub struct MediaInfoFile {
  pub media_info: MediaInfo,
  pub path: PathBuf,
}

impl MediaInfoFile {
  pub fn new(path: &Path) -> Self {
    // Charset, locale, and parameter tables are global to MediaInfoLib. `MediaInfo::new()`
    // sets them up once; changing them here for each file raced with parses on other threads.
    let media_info = MediaInfo::new();
    media_info.open(path).expect("Failed to open video file.");
    let path = path.to_path_buf();
    Self { media_info, path }
  }
}

#[test]
fn test_ascii_path() {
  let path = Path::new("./icons/icon.png");
  let path = std::path::absolute(path).unwrap();
  // Raw FFI would skip the one-time setup, which can rebuild the global parameter
  // tables while this test parses the file in a parallel test run.
  let media_info = MediaInfo::new();
  let error_code = media_info.open(&path).unwrap();
  assert_eq!(error_code, 1, "Error code should be 1.");
  let count = media_info.getCountByStreamKind(MediaInfoStreamKind::General);
  assert_eq!(count, 1, "General stream count should be 1.");
}

#[test]
fn test_non_ascii_path() {
  let source_path = Path::new("./icons/icon.png");
  let source_path = std::path::absolute(source_path).unwrap();
  let temp_dir = std::env::temp_dir();
  let target_path = temp_dir.join("bettermi測試.png");
  if target_path.exists() {
    let result = std::fs::remove_file(&target_path);
    assert!(
      result.is_ok(),
      "Failed to remove file {}",
      target_path.to_str().unwrap()
    );
  }
  std::fs::copy(source_path, &target_path).unwrap();
  // `MediaInfo::new()` applies a UTF-8 `LC_CTYPE` locale, which non-ASCII paths need
  // on Linux and macOS. Without it the C runtime starts in the "C" locale, and
  // `wcstombs` can't convert the path.
  let media_info = MediaInfo::new();
  let error_code = media_info.open(&target_path).unwrap();
  assert_eq!(error_code, 1, "Error code should be 1.");
  let count = media_info.getCountByStreamKind(MediaInfoStreamKind::General);
  drop(media_info);
  let result = std::fs::remove_file(&target_path);
  assert!(
    result.is_ok(),
    "Failed to remove file {}",
    target_path.to_str().unwrap()
  );
  assert_eq!(count, 1, "General stream count should be 1.");
}
