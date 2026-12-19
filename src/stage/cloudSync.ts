import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  STAGE_DOC_ID,
} from '../firebase';
import { WALL_DEFAULTS } from './data';
import { isValidHexColor, validateSerializedState } from './stageMath';
import type {
  CustomKind,
  CustomObjectData,
  EditableItemOverride,
  SerializedStageState,
} from './types';

const STAGE_PATH = `stages/${STAGE_DOC_ID}`;
const MAX_OVERRIDES = 40;
const MAX_CUSTOM_OBJECTS = 30;
const VALID_CUSTOM_KINDS: ReadonlySet<CustomKind> = new Set([
  'kursi',
  'meja',
  'panel',
  'tiang',
  'tanaman',
  'kardus',
  'tas',
  'aktor',
]);

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function safeText(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen) || fallback;
}

function sanitizeOverride(id: string, ov: EditableItemOverride): EditableItemOverride {
  return {
    name: safeText(ov.name, id, 80),
    desc: typeof ov.desc === 'string' ? ov.desc.trim().slice(0, 260) : '',
    x: Number.isFinite(ov.x) ? round3(Math.max(-6, Math.min(6, ov.x))) : 0,
    y: Number.isFinite(ov.y) ? round3(Math.max(-1, Math.min(5, ov.y))) : 0.1,
    z: Number.isFinite(ov.z) ? round3(Math.max(-6, Math.min(6, ov.z))) : 0,
    rotY: Number.isFinite(ov.rotY) ? round3(ov.rotY) : 0,
    scale: Number.isFinite(ov.scale) ? round3(Math.max(0.4, Math.min(2.0, ov.scale))) : 1,
    color: isValidHexColor(ov.color) ? ov.color : '#8b5a2b',
    visible: Boolean(ov.visible),
  };
}

function sanitizeCustomObject(co: CustomObjectData): CustomObjectData | null {
  const cleanId = safeText(co.id, '', 64).replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return null;
  const kind: CustomKind = VALID_CUSTOM_KINDS.has(co.kind) ? co.kind : 'kardus';
  return {
    id: cleanId,
    kind,
    name: safeText(co.name, 'Objek Tambahan', 80),
    desc: typeof co.desc === 'string' ? co.desc.trim().slice(0, 260) : '',
    x: Number.isFinite(co.x) ? round3(Math.max(-6, Math.min(6, co.x))) : 0,
    y: Number.isFinite(co.y) ? round3(Math.max(-1, Math.min(5, co.y))) : 0.1,
    z: Number.isFinite(co.z) ? round3(Math.max(-6, Math.min(6, co.z))) : 0,
    rotY: Number.isFinite(co.rotY) ? round3(co.rotY) : 0,
    scale: Number.isFinite(co.scale) ? round3(Math.max(0.4, Math.min(2.0, co.scale))) : 1,
    color: isValidHexColor(co.color) ? co.color : '#d97706',
    visible: co.visible !== false,
  };
}

export function sanitizeStageForCloud(state: SerializedStageState): SerializedStageState {
  const wallColors = {
    wallTop: isValidHexColor(state.wallColors.wallTop)
      ? state.wallColors.wallTop
      : WALL_DEFAULTS.wallTop,
    wallBot: isValidHexColor(state.wallColors.wallBot)
      ? state.wallColors.wallBot
      : WALL_DEFAULTS.wallBot,
    wood: isValidHexColor(state.wallColors.wood) ? state.wallColors.wood : WALL_DEFAULTS.wood,
    canopy: isValidHexColor(state.wallColors.canopy)
      ? state.wallColors.canopy
      : WALL_DEFAULTS.canopy,
  };

  const overrides: Record<string, EditableItemOverride> = {};
  const entries = Object.entries(state.overrides || {}).slice(0, MAX_OVERRIDES);
  for (const [rawId, ov] of entries) {
    const cleanId = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (!cleanId || !ov) continue;
    overrides[cleanId] = sanitizeOverride(cleanId, ov);
  }

  const customObjects: CustomObjectData[] = [];
  for (const item of (state.customObjects || []).slice(0, MAX_CUSTOM_OBJECTS)) {
    const clean = sanitizeCustomObject(item);
    if (clean) customObjects.push(clean);
  }

  return {
    version: 6,
    d0Layout: state.d0Layout === 'lurus' ? 'lurus' : 'serong',
    paintingId:
      state.paintingId === 'ukiran' || state.paintingId === 'mantingan'
        ? state.paintingId
        : 'pesisir',
    wallColors,
    overrides,
    customObjects,
  };
}

export function computeStageHash(state: SerializedStageState): string {
  const clean = sanitizeStageForCloud(state);
  const sortedOverrides = Object.keys(clean.overrides)
    .sort()
    .reduce<Record<string, EditableItemOverride>>((acc, key) => {
      acc[key] = clean.overrides[key];
      return acc;
    }, {});
  return JSON.stringify({
    version: clean.version,
    d0Layout: clean.d0Layout,
    paintingId: clean.paintingId,
    wallColors: clean.wallColors,
    overrides: sortedOverrides,
    customObjects: clean.customObjects,
  });
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface StageCloudPayload {
  state: SerializedStageState;
  hash: string;
  updatedAtMs: number | null;
  updatedByName: string | null;
}

export function subscribeStageState(
  onData: (payload: StageCloudPayload) => void,
  onMissing: () => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const stageRef = doc(db, 'stages', STAGE_DOC_ID);
  return onSnapshot(
    stageRef,
    (snap) => {
      if (!snap.exists()) {
        onMissing();
        return;
      }
      const data = snap.data();
      const validated = validateSerializedState(data);
      if (!validated) {
        onMissing();
        return;
      }
      const clean = sanitizeStageForCloud(validated);
      const updatedAt =
        data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : null;
      const updatedByName =
        typeof data.updatedByName === 'string' && data.updatedByName.trim().length > 0
          ? data.updatedByName.trim().slice(0, 80)
          : null;

      onData({
        state: clean,
        hash: computeStageHash(clean),
        updatedAtMs: updatedAt,
        updatedByName,
      });
    },
    (err) => {
      onError(err);
    },
  );
}

export async function saveStageStateToCloud(
  state: SerializedStageState,
  user: User,
  hasExistingDoc: boolean,
): Promise<string> {
  const clean = sanitizeStageForCloud(state);
  const stageRef = doc(db, 'stages', STAGE_DOC_ID);
  const updatedByName = safeText(user.displayName, 'Admin', 80);

  if (!hasExistingDoc) {
    try {
      await setDoc(stageRef, {
        ...clean,
        ownerId: user.uid,
        updatedByName,
        updatedAt: serverTimestamp(),
      });
      return computeStageHash(clean);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, STAGE_PATH);
    }
  } else {
    try {
      await updateDoc(stageRef, {
        version: clean.version,
        d0Layout: clean.d0Layout,
        paintingId: clean.paintingId,
        wallColors: clean.wallColors,
        overrides: clean.overrides,
        customObjects: clean.customObjects,
        updatedByName,
        updatedAt: serverTimestamp(),
      });
      return computeStageHash(clean);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, STAGE_PATH);
    }
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /resource-exhausted|quota/i.test(msg);
}

export function formatSyncTimeId(ms: number | null): string {
  if (!ms) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}
