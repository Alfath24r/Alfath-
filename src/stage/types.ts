export type ActKey =
  | 'interlude'
  | 'babak1'
  | 'transisi'
  | 'babak2'
  | 'babak3'
  | 'ending';

export type AppMode = 'stage' | 'edit' | 'truck' | 'notes';
export type D0Layout = 'serong' | 'lurus';
export type TruckOption = 'A' | 'B';
export type PaintingId = 'pesisir' | 'ukiran' | 'mantingan';
export type StagePresetCam = 'arena' | 'depan' | 'atas' | 'kiri' | 'kanan' | 'pintu';
export type TruckPresetCam = 'iso' | 'atas' | 'belakang' | 'samping';
export type CustomKind =
  | 'kursi'
  | 'meja'
  | 'panel'
  | 'tiang'
  | 'tanaman'
  | 'kardus'
  | 'tas'
  | 'aktor';

export type ActorId = 'ari' | 'tatik' | 'yuni' | 'suci' | 'bima' | 'riya' | 'maul';

export interface ActorActState {
  show: boolean;
  x: number;
  z: number;
  y: number;
  ry: number;
  pose?: 'stand' | 'sit' | 'crouch';
}

export interface CalendarSpec {
  monthYear: string;
  dayNumber: string;
  dayName: string;
  subText: string;
  accentColor: string;
  highlightBadge?: string;
}

export interface ActConfig {
  key: ActKey;
  shortLabel: string;
  title: string;
  subtitle: string;
  periodLabel: string;
  flashbackCue?: string;
  calendar: CalendarSpec;
  ambient: number;
  ambientInt: number;
  hemiSky: number;
  hemiGnd: number;
  hemiInt: number;
  keyColor: number;
  keyInt: number;
  fillColor: number;
  fillInt: number;
  profileColor: number;
  profileInt: number;
  warmInt: number;
  pendantInt: number;
  gandokInt: number;
  sconceInt: number;
  beamScale: number;
  glowScale: number;
  bg: number;
  fog: number;
  d0Open: number;
  g1Open: number;
  sketsel: number;
  tvOn: boolean;
  fanOn: boolean;
  bagsOn: boolean;
  suciBagOn: boolean;
  certVisible: boolean;
  belly: number;
  actors: Record<ActorId, ActorActState>;
}

export interface WallColors {
  wallTop: string;
  wallBot: string;
  wood: string;
  canopy: string;
}

export interface EditableItemOverride {
  name: string;
  desc: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  color: string;
  visible: boolean;
}

export interface CustomObjectData extends EditableItemOverride {
  id: string;
  kind: CustomKind;
}

export interface SerializedStageState {
  version: number;
  d0Layout: D0Layout;
  paintingId: PaintingId;
  wallColors: WallColors;
  overrides: Record<string, EditableItemOverride>;
  customObjects: CustomObjectData[];
}

export interface EditableItemSnapshot {
  id: string;
  name: string;
  meta: string;
  desc: string;
  group: 'set' | 'prop' | 'actor';
  x: number;
  y: number;
  z: number;
  rotDeg: number;
  scale: number;
  color: string;
  defaultColor: string;
  visible: boolean;
  lockedPos: boolean;
  isCustom: boolean;
  kind: string;
}

export interface VisualToggles {
  actorLabels: boolean;
  modLabels: boolean;
  beams: boolean;
  seams: boolean;
  actors: boolean;
  spikes: boolean;
  lightPlot: boolean;
  sightlines: boolean;
  proseniumMask: boolean;
}

export interface StageEngineSnapshot {
  act: ActKey;
  mode: AppMode;
  d0Layout: D0Layout;
  paintingId: PaintingId;
  explode: number;
  d0Open: number;
  g1Open: number;
  sketsel: number;
  dragMode: boolean;
  snapGrid: boolean;
  selectedId: string | null;
  selectedItem: EditableItemSnapshot | null;
  editableList: Array<{ id: string; name: string; group: 'set' | 'prop' | 'actor' }>;
  wallColors: WallColors;
  toggles: VisualToggles;
  truckOption: TruckOption;
  truckExplode: number;
  truckGate: number;
  undoCount: number;
  webglError: string | null;
}

export interface TruckPayloadSummary {
  option: TruckOption;
  weightKg: number;
  capacityKg: number;
  utilizationPct: number;
  barColor: 'emerald' | 'amber';
  headline: string;
  notes: string[];
}
