/*
 *   Copyright (c) 2024-2026. caoccao.com Sam Cao
 *   All rights reserved.

 *   Licensed under the Apache License, Version 2.0 (the "License");
 *   you may not use this file except in compliance with the License.
 *   You may obtain a copy of the License at

 *   http://www.apache.org/licenses/LICENSE-2.0

 *   Unless required by applicable law or agreed to in writing, software
 *   distributed under the License is distributed on an "AS IS" BASIS,
 *   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *   See the License for the specific language governing permissions and
 *   limitations under the License.
 */

export interface About {
  appVersion: string;
  mediaInfoVersion: string;
}

export enum FormatPrecision {
  Zero = "Zero",
  One = "One",
  Two = "Two",
  Three = "Three",
}

export enum FormatUnit {
  K = "K",
  KM = "KM",
  KMG = "KMG",
  KMGT = "KMGT",
}

export enum SizeUnits {
  Binary = "Binary",
  Decimal = "Decimal",
}

export const defaultSizeUnits = typeof navigator !== "undefined" && /Macintosh/i.test(navigator.userAgent)
  ? SizeUnits.Decimal
  : SizeUnits.Binary;

export interface ConfigNumberFormat {
  precision: FormatPrecision;
  unit: FormatUnit;
  sizeUnits: SizeUnits;
}

export enum Language {
  De = "de",
  EnUS = "en-US",
  Es = "es",
  Fr = "fr",
  It = "it",
  Ja = "ja",
  ZhCN = "zh-CN",
  ZhHK = "zh-HK",
  ZhTW = "zh-TW",
}

export interface ConfigStreamFormat {
  bitRate: ConfigNumberFormat;
  size: ConfigNumberFormat;
}

export enum MkvPriority {
  Lowest = "Lowest",
  Lower = "Lower",
  Normal = "Normal",
  Higher = "Higher",
  Highest = "Highest",
}

export interface ConfigMkvLanguages {
  preferred: string[];
}

export interface ConfigMkvAdditionalParameters {
  priority: MkvPriority;
}

export interface ConfigMkvTitleAutocompletion {
  titles: string[];
}

export interface ConfigMkv {
  mkvToolNixPath: string;
  additionalParameters: ConfigMkvAdditionalParameters;
  languages: ConfigMkvLanguages;
  titleAutocompletion: ConfigMkvTitleAutocompletion;
}

export interface ConfigBatchMkvExtract {
  path: string;
}

export interface ConfigBDMaster {
  path: string;
}

export interface ConfigMpcHc {
  path: string;
}

export interface ConfigFfmpeg {
  path: string;
}

export interface ConfigCardView {
  showGeneral: boolean;
  showVideo: boolean;
  showAudio: boolean;
  showSubtitle: boolean;
  showImage: boolean;
  showMenu: boolean;
}

export interface ConfigDetailView {
  showGeneral: boolean;
  showVideo: boolean;
  showAudio: boolean;
  showSubtitle: boolean;
  showImage: boolean;
  showMenu: boolean;
}

export interface ConfigView {
  card: ConfigCardView;
  detail: ConfigDetailView;
}

export enum UpdateCheckInterval {
  Daily = "Daily",
  Weekly = "Weekly",
  Monthly = "Monthly",
}

export interface ConfigUpdate {
  checkInterval: UpdateCheckInterval;
  lastChecked: number;
  lastVersion: string;
  ignoreVersion: string;
}

export interface ConfigWindowPosition {
  x: number;
  y: number;
}

export interface ConfigWindowSize {
  width: number;
  height: number;
}

export interface ConfigWindow {
  position: ConfigWindowPosition;
  size: ConfigWindowSize;
}

export interface ConfigTemplateGroup {
  properties: string[];
}

export interface ConfigTemplates {
  general: ConfigTemplateGroup;
  video: ConfigTemplateGroup;
  audio: ConfigTemplateGroup;
  text: ConfigTemplateGroup;
  other: ConfigTemplateGroup;
  image: ConfigTemplateGroup;
  menu: ConfigTemplateGroup;
}

export interface Config {
  appendOnFileDrop: boolean;
  displayMode: DisplayMode;
  theme: Theme;
  directoryMode: ConfigDirectoryMode;
  fileExtensions: ConfigFileExtensions;
  language: Language;
  video: ConfigStreamFormat;
  audio: ConfigStreamFormat;
  subtitle: ConfigStreamFormat;
  mkv: ConfigMkv;
  batchMkvExtract: ConfigBatchMkvExtract;
  bdMaster: ConfigBDMaster;
  mpcHc: ConfigMpcHc;
  ffmpeg: ConfigFfmpeg;
  view: ConfigView;
  update: ConfigUpdate;
  window: ConfigWindow;
  templates: ConfigTemplates;
}

export enum DisplayMode {
  Auto = "Auto",
  Light = "Light",
  Dark = "Dark",
}

export enum Theme {
  Ocean = "Ocean",
  Aqua = "Aqua",
  Sky = "Sky",
  Arctic = "Arctic",
  Glacier = "Glacier",
  Mist = "Mist",
  Slate = "Slate",
  Charcoal = "Charcoal",
  Midnight = "Midnight",
  Indigo = "Indigo",
  Violet = "Violet",
  Lavender = "Lavender",
  Rose = "Rose",
  Blush = "Blush",
  Coral = "Coral",
  Sunset = "Sunset",
  Amber = "Amber",
  Sand = "Sand",
  Forest = "Forest",
  Emerald = "Emerald",
}

export enum ConfigDirectoryMode {
  All = "All",
  Audio = "Audio",
  Image = "Image",
  Video = "Video",
}

export interface ConfigFileExtensions {
  audio: string[];
  image: string[];
  video: string[];
}

export enum ControlStatus {
  Hidden,
  Selected,
  Visible,
}

export interface DialogJsonCode {
  title: string;
  jsonCode: Array<StreamPropertyMap> | null;
}

export interface DialogNotification {
  title: string;
  type: DialogNotificationType;
}

export enum DialogNotificationType {
  Info,
  Error,
}

export interface Info {
  file: String;
  stream: StreamKind;
  property: String;
  value: String;
}

export interface Parameter {
  id: number;
  stream: StreamKind;
  property: string;
}

export interface PropertyValue {
  property: string;
  value: string;
}

export interface StreamCount {
  stream: StreamKind;
  count: number;
}

export enum StreamKind {
  General = "General",
  Video = "Video",
  Audio = "Audio",
  Text = "Text",
  Other = "Other",
  Image = "Image",
  Menu = "Menu",
  Max = "Max",
}

export interface StreamProperty {
  stream: StreamKind;
  property: String;
}

export interface StreamPropertyMap {
  stream: StreamKind;
  num: number;
  propertyMap: Record<string, string>;
}

export interface MkvTrack {
  id: number;
  number: number;
  type: string;
  codec: string;
  codecId: string;
  trackName: string;
  language: string;
}

export interface MkvToolNixStatus {
  mkvmergeFound: boolean;
  mkvextractFound: boolean;
  mkvpropeditFound: boolean;
  mkvToolNixPath: string;
}

export interface BatchMkvExtractStatus {
  found: boolean;
  path: string;
}

export interface BDMasterStatus {
  found: boolean;
  path: string;
}

export interface MpcHcStatus {
  found: boolean;
  path: string;
}

export interface FfmpegStatus {
  found: boolean;
  path: string;
}

export interface BDStatus {
  isBluRay: boolean;
  isFolder: boolean;
}

export interface UpdateCheckResult {
  hasUpdate: boolean;
  latestVersion: string | null;
}

export interface MkvextractProgress {
  percent: number;
  done: boolean;
  cancelled: boolean;
  error: string | null;
}

export interface MkvmergeProgress {
  percent: number;
  done: boolean;
  cancelled: boolean;
  error: string | null;
}

export interface MkvStatisticsFixed {
  file: string;
}

export interface MkvpropeditProgress {
  file: string;
  percent: number;
  done: boolean;
  error: string | null;
}

export interface FfmpegCaptureProgress {
  percent: number;
  done: boolean;
  cancelled: boolean;
  error: string | null;
  // Which pass the progress refers to: "capture" (ffmpeg) or "trim" (post-process).
  phase: string;
  // Number of images processed / total to process during the trim pass (0 during capture).
  current: number;
  total: number;
}

export interface FfmpegCaptureFrame {
  bytes: number[];
}

export interface FfmpegTrimOptions {
  enabled: boolean;
  color: string;
  tolerance: number;
  // Number of worker threads for the trim pass (defaults to CPU core count).
  threads: number;
}

export enum TabType {
  About,
  Config,
  Details,
  List,
}

export interface TabControl {
  type: TabType;
  index: number;
  value: string | null;
}

export function getLanguages(): Language[] {
  return [
    Language.De,
    Language.EnUS,
    Language.Es,
    Language.Fr,
    Language.It,
    Language.Ja,
    Language.ZhCN,
    Language.ZhHK,
    Language.ZhTW,
  ];
}

export function getLanguageLabel(language: Language): string {
  switch (language) {
    case Language.De: return "Deutsch";
    case Language.EnUS: return "English (US)";
    case Language.Es: return "Español";
    case Language.Fr: return "Français";
    case Language.It: return "Italiano";
    case Language.Ja: return "日本語";
    case Language.ZhCN: return "简体中文";
    case Language.ZhHK: return "繁體中文 (香港)";
    case Language.ZhTW: return "繁體中文 (臺灣)";
  }
}

export function getFormatPrecisions(): FormatPrecision[] {
  return [FormatPrecision.Zero, FormatPrecision.One, FormatPrecision.Two, FormatPrecision.Three];
}

export function getFormatUnits(): FormatUnit[] {
  return [
    FormatUnit.K,
    FormatUnit.KM,
    FormatUnit.KMG,
    FormatUnit.KMGT,
  ];
}

export function getFormatPrecisionLabel(precision: FormatPrecision): string {
  switch (precision) {
    case FormatPrecision.Zero: return "#";
    case FormatPrecision.One: return "#.#";
    case FormatPrecision.Two: return "#.##";
    case FormatPrecision.Three: return "#.###";
  }
}

export function getFormatUnitLabel(unit: FormatUnit): string {
  switch (unit) {
    case FormatUnit.K: return "k";
    case FormatUnit.KM: return "k/M";
    case FormatUnit.KMG: return "k/M/G";
    case FormatUnit.KMGT: return "k/M/G/T";
  }
}

export function getConfigDirectoryModes(): ConfigDirectoryMode[] {
  return [
    ConfigDirectoryMode.All,
    ConfigDirectoryMode.Audio,
    ConfigDirectoryMode.Image,
    ConfigDirectoryMode.Video,
  ];
}

export function getDisplayModes(): DisplayMode[] {
  return [
    DisplayMode.Auto,
    DisplayMode.Light,
    DisplayMode.Dark,
  ];
}

export function getThemes(): Theme[] {
  return [
    Theme.Ocean,
    Theme.Aqua,
    Theme.Sky,
    Theme.Arctic,
    Theme.Glacier,
    Theme.Mist,
    Theme.Slate,
    Theme.Charcoal,
    Theme.Midnight,
    Theme.Indigo,
    Theme.Violet,
    Theme.Lavender,
    Theme.Rose,
    Theme.Blush,
    Theme.Coral,
    Theme.Sunset,
    Theme.Amber,
    Theme.Sand,
    Theme.Forest,
    Theme.Emerald,
  ];
}

const streamKindToColorMap = new Map<StreamKind, string>();
streamKindToColorMap.set(StreamKind.General, "lime");
streamKindToColorMap.set(StreamKind.Video, "orange");
streamKindToColorMap.set(StreamKind.Audio, "amber");
streamKindToColorMap.set(StreamKind.Text, "emerald");
streamKindToColorMap.set(StreamKind.Other, "neutral");
streamKindToColorMap.set(StreamKind.Image, "sky");
streamKindToColorMap.set(StreamKind.Menu, "indigo");
streamKindToColorMap.set(StreamKind.Max, "lime");

export const STREAM_KIND_TO_COLOR_MAP = Object.freeze(streamKindToColorMap);

const streamKindToIndexMap = new Map<StreamKind, number>();
streamKindToIndexMap.set(StreamKind.General, 0);
streamKindToIndexMap.set(StreamKind.Video, 1);
streamKindToIndexMap.set(StreamKind.Audio, 2);
streamKindToIndexMap.set(StreamKind.Text, 3);
streamKindToIndexMap.set(StreamKind.Other, 4);
streamKindToIndexMap.set(StreamKind.Image, 5);
streamKindToIndexMap.set(StreamKind.Menu, 6);
streamKindToIndexMap.set(StreamKind.Max, 7);

export const STREAM_KIND_TO_INDEX_MAP = Object.freeze(streamKindToIndexMap);

export const STREAM_KINDS = Object.freeze([
  StreamKind.General,
  StreamKind.Video,
  StreamKind.Audio,
  StreamKind.Text,
  StreamKind.Other,
  StreamKind.Image,
  StreamKind.Menu,
  StreamKind.Max,
]);
