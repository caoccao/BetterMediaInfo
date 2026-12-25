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

use crate::media_info::MediaInfoStreamKind;

#[derive(Debug)]
pub struct Stream<'a> {
  pub parameter: &'a str,
  pub stream_kind: MediaInfoStreamKind,
}

impl<'a> Stream<'a> {
  pub fn parse(info_parameters: &'a str) -> Vec<Self> {
    let mut streams = Vec::new();
    let mut kind = None;
    for line in info_parameters.lines().map(str::trim) {
      if line.is_empty() {
        kind = None;
      } else if let Some(stream_kind) = kind {
        streams.push(Self {
          stream_kind,
          parameter: line,
        });
      } else {
        let stream_kind = MediaInfoStreamKind::parse(line);
        if stream_kind == MediaInfoStreamKind::Max {
          log::error!("Unexpected stream {line}.");
          break;
        }
        kind = Some(stream_kind);
      }
    }
    streams
  }
}
