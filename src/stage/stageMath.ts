import { TRUCK_CAPACITY_KG, WALL_DEFAULTS } from './data';
import type {
  D0Layout,
  PaintingId,
  SerializedStageState,
  TruckOption,
  TruckPayloadSummary,
} from './types';

export function getFloorHeightAt(x: number, z: number): number {
  if (x >= 1.15 && x <= 3.25 && z >= -3.15 && z <= 0.95) {
    return 0.2;
  }
  if (x >= -3.65 && x <= 2.45 && z >= -3.15 && z <= 1.45) {
    return 0.1;
  }
  return 0.0;
}

export function snapAndClampPos(
  x: number,
  z: number,
  snapGrid: boolean,
): { x: number; y: number; z: number } {
  let nx = snapGrid ? Math.round(x * 10) / 10 : x;
  let nz = snapGrid ? Math.round(z * 10) / 10 : z;
  nx = Math.max(-4.5, Math.min(4.5, nx));
  nz = Math.max(-3.0, Math.min(2.6, nz));
  return { x: nx, y: getFloorHeightAt(nx, nz), z: nz };
}

export function getD0Transform(layout: D0Layout): {
  d0Pos: { x: number; y: number; z: number };
  d0RotY: number;
  cornerPostVisible: boolean;
  wisuhPos: { x: number; y: number; z: number };
  plantLeftPos: { x: number; y: number; z: number };
} {
  if (layout === 'lurus') {
    return {
      d0Pos: { x: -3.0, y: 0.1, z: -3.1 },
      d0RotY: 0,
      cornerPostVisible: false,
      wisuhPos: { x: -3.38, y: 0.1, z: -2.55 },
      plantLeftPos: { x: -3.26, y: 0.1, z: -1.1 },
    };
  }
  return {
    d0Pos: { x: -2.824, y: 0.1, z: -2.676 },
    d0RotY: Math.PI / 4,
    cornerPostVisible: true,
    wisuhPos: { x: -3.36, y: 0.1, z: -1.96 },
    plantLeftPos: { x: -3.26, y: 0.1, z: -0.78 },
  };
}

export function calcTruckPayload(option: TruckOption): TruckPayloadSummary {
  const isA = option === 'A';
  const weightKg = isA ? 270 : 765;
  const utilizationPct = Math.round((weightKg / TRUCK_CAPACITY_KG) * 100);
  if (isA) {
    return {
      option: 'A',
      weightKg,
      capacityKg: TRUCK_CAPACITY_KG,
      utilizationPct,
      barColor: 'emerald',
      headline: '~270 kg · Bak 243 × 160 cm · Panel 240 × 120 cm tidur rata',
      notes: [
        'Lapisan bawah: 6 panel dinding KD 240×120 cm (D0–G2) tidur rata (~68 kg).',
        'Samping: 2 gulungan vinyl matte, Sketsel lipat 12 cm, Lis Mahkota LM (~4 kg).',
        'Atas: 2 boks kontainer properti, kardus kipas & 3 tas ending.',
        'Sofa, kursi tunggal & meja tamu disewa lokal Solo (hemat tenaga kru).',
      ],
    };
  }
  return {
    option: 'B',
    weightKg,
    capacityKg: TRUCK_CAPACITY_KG,
    utilizationPct,
    barColor: 'amber',
    headline: '~765 kg · Wajib tanpa kaca meja & tanpa sofa solid permanen',
    notes: [
      'Lapisan bawah: 6 panel dinding KD 240×120 cm tidur rata (~68 kg).',
      'Samping: 2 gulungan vinyl, Sketsel lipat 12 cm, Lis Mahkota LM.',
      'Tengah: Boks kontainer properti & kardus kipas.',
      'Atas: Kursi rotan/jati ringan ditumpuk — tanpa daun kaca agar aman di perjalanan.',
    ],
  };
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return Math.round((rad * 180) / Math.PI);
}

export function isValidHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val);
}

export function validateSerializedState(input: unknown): SerializedStageState | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const d0Layout: D0Layout = raw.d0Layout === 'lurus' ? 'lurus' : 'serong';
  const validPaintings: PaintingId[] = ['pesisir', 'ukiran', 'mantingan'];
  const paintingId: PaintingId =
    typeof raw.paintingId === 'string' && validPaintings.includes(raw.paintingId as PaintingId)
      ? (raw.paintingId as PaintingId)
      : 'pesisir';

  const rawColors = (raw.wallColors && typeof raw.wallColors === 'object'
    ? raw.wallColors
    : {}) as Record<string, unknown>;

  const wallColors = {
    wallTop: isValidHexColor(rawColors.wallTop) ? rawColors.wallTop : WALL_DEFAULTS.wallTop,
    wallBot: isValidHexColor(rawColors.wallBot) ? rawColors.wallBot : WALL_DEFAULTS.wallBot,
    wood: isValidHexColor(rawColors.wood) ? rawColors.wood : WALL_DEFAULTS.wood,
    canopy: isValidHexColor(rawColors.canopy) ? rawColors.canopy : WALL_DEFAULTS.canopy,
  };

  const overrides: SerializedStageState['overrides'] = {};
  if (raw.overrides && typeof raw.overrides === 'object') {
    for (const [id, v] of Object.entries(raw.overrides as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const ov = v as Record<string, unknown>;
      overrides[id] = {
        name: typeof ov.name === 'string' ? ov.name : id,
        desc: typeof ov.desc === 'string' ? ov.desc : '',
        x: typeof ov.x === 'number' && Number.isFinite(ov.x) ? ov.x : 0,
        y: typeof ov.y === 'number' && Number.isFinite(ov.y) ? ov.y : 0.1,
        z: typeof ov.z === 'number' && Number.isFinite(ov.z) ? ov.z : 0,
        rotY: typeof ov.rotY === 'number' && Number.isFinite(ov.rotY) ? ov.rotY : 0,
        scale:
          typeof ov.scale === 'number' && Number.isFinite(ov.scale)
            ? Math.max(0.4, Math.min(2.0, ov.scale))
            : 1,
        color: isValidHexColor(ov.color) ? ov.color : '#8b5a2b',
        visible: typeof ov.visible === 'boolean' ? ov.visible : true,
      };
    }
  }

  const customObjects: SerializedStageState['customObjects'] = [];
  if (Array.isArray(raw.customObjects)) {
    for (const item of raw.customObjects) {
      if (!item || typeof item !== 'object') continue;
      const co = item as Record<string, unknown>;
      if (typeof co.id !== 'string' || typeof co.kind !== 'string') continue;
      customObjects.push({
        id: co.id,
        kind: co.kind as SerializedStageState['customObjects'][number]['kind'],
        name: typeof co.name === 'string' ? co.name : 'Objek Tambahan',
        desc: typeof co.desc === 'string' ? co.desc : '',
        x: typeof co.x === 'number' && Number.isFinite(co.x) ? co.x : 0,
        y: typeof co.y === 'number' && Number.isFinite(co.y) ? co.y : 0.1,
        z: typeof co.z === 'number' && Number.isFinite(co.z) ? co.z : 0,
        rotY: typeof co.rotY === 'number' && Number.isFinite(co.rotY) ? co.rotY : 0,
        scale:
          typeof co.scale === 'number' && Number.isFinite(co.scale)
            ? Math.max(0.4, Math.min(2.0, co.scale))
            : 1,
        color: isValidHexColor(co.color) ? co.color : '#d97706',
        visible: co.visible !== false,
      });
    }
  }

  return {
    version: 6,
    d0Layout,
    paintingId,
    wallColors,
    overrides,
    customObjects,
  };
}
