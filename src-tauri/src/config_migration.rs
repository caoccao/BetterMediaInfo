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

use serde::Deserialize;

use crate::config::{ConfigNumberFormat, FormatPrecision, FormatUnit, SizeUnits};

#[derive(Deserialize)]
enum StoredUnit {
  KMi,
  KMiGi,
  KMiGiTi,
  #[serde(untagged)]
  Current(FormatUnit),
}

#[derive(Deserialize)]
pub(crate) struct StoredNumberFormat {
  #[serde(default)]
  precision: FormatPrecision,
  unit: Option<StoredUnit>,
  #[serde(rename = "sizeUnits")]
  size_units: Option<SizeUnits>,
}

impl From<StoredNumberFormat> for ConfigNumberFormat {
  fn from(stored: StoredNumberFormat) -> Self {
    // Despite their labels, the old Mi/Gi/Ti options divided by powers of 1000.
    let (unit, default_units) = match stored.unit {
      Some(StoredUnit::KMi) => (FormatUnit::KM, SizeUnits::Decimal),
      Some(StoredUnit::KMiGi) => (FormatUnit::KMG, SizeUnits::Decimal),
      Some(StoredUnit::KMiGiTi) => (FormatUnit::KMGT, SizeUnits::Decimal),
      Some(StoredUnit::Current(unit)) => (unit, SizeUnits::default()),
      None => (FormatUnit::default(), SizeUnits::default()),
    };
    Self {
      precision: stored.precision,
      unit,
      size_units: stored.size_units.unwrap_or(default_units),
    }
  }
}

#[cfg(test)]
mod tests {
  use super::*;
  use serde_json::json;

  #[test]
  fn legacy_units_keep_their_decimal_scale_and_limit() {
    for (legacy, current) in [("KMi", "KM"), ("KMiGi", "KMG"), ("KMiGiTi", "KMGT")] {
      let format: ConfigNumberFormat = serde_json::from_value(json!({ "precision": "One", "unit": legacy })).unwrap();
      assert_eq!(
        serde_json::to_value(format).unwrap(),
        json!({ "precision": "One", "unit": current, "sizeUnits": "Decimal" })
      );
    }
  }

  #[test]
  fn explicit_size_units_and_three_decimal_places_round_trip() {
    for units in ["Binary", "Decimal"] {
      let value = json!({ "precision": "Three", "unit": "KMGT", "sizeUnits": units });
      let format: ConfigNumberFormat = serde_json::from_value(value.clone()).unwrap();
      assert_eq!(serde_json::to_value(format).unwrap(), value);
    }
  }
}
