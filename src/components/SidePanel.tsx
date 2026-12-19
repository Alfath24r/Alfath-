import {
  Camera,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  Eye,
  EyeOff,
  Grid3x3,
  Lock,
  LogIn,
  LogOut,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  ACT_PROP_CHECKLIST,
  ACTS,
  NOTULEN_DECISIONS,
  PAINTING_PRESETS,
  TBJT_SPECS,
} from '../stage/data';
import { calcTruckPayload } from '../stage/stageMath';
import type {
  CustomKind,
  D0Layout,
  PaintingId,
  StageEngineSnapshot,
  StagePresetCam,
  TruckOption,
  TruckPresetCam,
  VisualToggles,
  WallColors,
} from '../stage/types';

import { formatSyncTimeId } from '../stage/cloudSync';

export type SyncStatus = 'connecting' | 'synced' | 'saving' | 'unsaved' | 'error';

interface SidePanelProps {
  open: boolean;
  snapshot: StageEngineSnapshot;
  isAdmin: boolean;
  authLoading: boolean;
  userEmail: string | null;
  syncStatus: SyncStatus;
  hasCloudDoc: boolean;
  lastSyncMs: number | null;
  syncErrorMsg: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onClose: () => void;
  onSetD0Layout: (layout: D0Layout) => void;
  onSetPainting: (id: PaintingId) => void;
  onSetMechanical: (key: 'explode' | 'd0Open' | 'g1Open' | 'sketsel', val: number) => void;
  onSetToggle: (key: keyof VisualToggles, val: boolean) => void;
  onSetCameraPreset: (preset: StagePresetCam) => void;
  onSetTruckCamera: (preset: TruckPresetCam) => void;
  onSetTruckOption: (opt: TruckOption) => void;
  onSetTruckExplode: (val: number) => void;
  onSetTruckGate: (val: number) => void;
  onToggleDrag: () => void;
  onToggleSnap: () => void;
  onSelectItem: (id: string) => void;
  onUpdateMeta: (patch: { name?: string; desc?: string }) => void;
  onUpdateTransform: (patch: {
    x?: number;
    y?: number;
    z?: number;
    rotDeg?: number;
    scale?: number;
  }) => void;
  onSnapToFloor: () => void;
  onUpdateColor: (hex: string) => void;
  onResetColor: () => void;
  onToggleVisibility: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddCustom: (kind: CustomKind) => void;
  onUpdateWallColors: (patch: Partial<WallColors>) => void;
  onUndo: () => void;
  onSave: () => void;
  onOpenJson: () => void;
  onOpenReset: () => void;
}

const STAGE_CAMS: Array<{ id: StagePresetCam; label: string }> = [
  { id: 'arena', label: 'Arena 3/4' },
  { id: 'depan', label: 'Depan' },
  { id: 'atas', label: 'Atas Denah' },
  { id: 'kiri', label: 'Tribun Kiri' },
  { id: 'kanan', label: 'Tribun Kanan' },
  { id: 'pintu', label: 'Fokus D0' },
];

const TRUCK_CAMS: Array<{ id: TruckPresetCam; label: string }> = [
  { id: 'iso', label: 'Isometrik' },
  { id: 'atas', label: 'Atas Bak' },
  { id: 'belakang', label: 'Belakang' },
  { id: 'samping', label: 'Samping' },
];

const TOGGLE_LIST: Array<{ key: keyof VisualToggles; label: string; group: 'view' | 'tbjt' }> = [
  { key: 'actorLabels', label: 'Label Aktor', group: 'view' },
  { key: 'modLabels', label: 'Label Modul', group: 'view' },
  { key: 'beams', label: 'Sorot Lampu', group: 'view' },
  { key: 'actors', label: 'Tampilkan Aktor', group: 'view' },
  { key: 'spikes', label: 'Spike Mark', group: 'view' },
  { key: 'seams', label: 'Garis Sambung KD', group: 'view' },
  { key: 'lightPlot', label: 'Light Plot TBJT 1–10', group: 'tbjt' },
  { key: 'sightlines', label: 'Sightline Penonton', group: 'tbjt' },
  { key: 'proseniumMask', label: 'Masking Prosenium', group: 'tbjt' },
];

const CUSTOM_KINDS: Array<{ kind: CustomKind; label: string }> = [
  { kind: 'kursi', label: 'Kursi' },
  { kind: 'meja', label: 'Meja' },
  { kind: 'panel', label: 'Panel KD' },
  { kind: 'tiang', label: 'Tiang' },
  { kind: 'tanaman', label: 'Tanaman' },
  { kind: 'kardus', label: 'Kardus' },
  { kind: 'tas', label: 'Tas' },
  { kind: 'aktor', label: 'Aktor' },
];

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-stone-400">
      {children}
    </h3>
  );
}

export function SidePanel(props: SidePanelProps) {
  const { open, snapshot, isAdmin } = props;
  if (!open) return null;

  const act = ACTS[snapshot.act];
  const payload = calcTruckPayload(snapshot.truckOption);
  const sel = snapshot.selectedItem;
  const syncTime = formatSyncTimeId(props.lastSyncMs);

  const syncLabel =
    props.syncStatus === 'connecting'
      ? 'Menghubungkan ke cloud...'
      : props.syncStatus === 'saving'
        ? 'Menyimpan ke cloud...'
        : props.syncStatus === 'error'
          ? props.syncErrorMsg || 'Sinkronisasi cloud terkendala'
          : !props.hasCloudDoc
            ? 'Belum disimpan ke cloud'
            : props.syncStatus === 'unsaved'
              ? 'Menunggu simpan ke cloud...'
              : syncTime
                ? `Tersinkron ke semua perangkat · ${syncTime}`
                : 'Tersinkron ke semua perangkat';

  const heading =
    snapshot.mode === 'stage'
      ? 'Kontrol Panggung'
      : snapshot.mode === 'edit'
        ? 'Editor Tata Letak'
        : snapshot.mode === 'truck'
          ? 'Muatan Bak L300'
          : 'Notulen & Naskah';

  return (
    <aside
      aria-label={heading}
      data-testid="side-panel"
      className="fixed top-16 sm:top-[72px] right-3 max-h-[calc(100dvh-168px)] sm:max-h-[calc(100dvh-152px)] z-30 w-[calc(100vw-24px)] max-w-[340px] rounded-2xl bg-[#0c0f16]/96 border border-white/12 shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 shrink-0">
        <h2 className="font-display text-sm font-semibold text-stone-100">{heading}</h2>
        <button
          type="button"
          onClick={props.onClose}
          aria-label="Tutup panel"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/10 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-5 text-xs text-stone-200">
        {/* === STAGE MODE === */}
        {snapshot.mode === 'stage' && (
          <>
            <section className="space-y-2">
              <SectionTitle>Sudut Kamera</SectionTitle>
              <div className="grid grid-cols-3 gap-1.5">
                {STAGE_CAMS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => props.onSetCameraPreset(cam.id)}
                    className="min-h-[34px] px-2 rounded-lg bg-white/6 hover:bg-white/14 border border-white/8 text-[11px] font-medium text-stone-200 flex items-center justify-center gap-1 transition whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
                  >
                    <Camera className="w-3 h-3 text-stone-400 shrink-0" />
                    <span className="truncate">{cam.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <SectionTitle>Orientasi Pintu Masuk D0</SectionTitle>
                {!isAdmin && <Lock className="w-3 h-3 text-stone-500 shrink-0" />}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['serong', 'Serong 45°'],
                    ['lurus', 'Lurus Sejajar'],
                  ] as Array<[D0Layout, string]>
                ).map(([layout, label]) => (
                  <button
                    key={layout}
                    type="button"
                    data-testid={`d0-${layout}`}
                    aria-pressed={snapshot.d0Layout === layout}
                    disabled={!isAdmin}
                    onClick={() => props.onSetD0Layout(layout)}
                    className={`min-h-[38px] px-2.5 rounded-lg text-[11.5px] font-semibold border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                      !isAdmin ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
                    } ${
                      snapshot.d0Layout === layout
                        ? 'bg-amber-500 text-stone-950 border-amber-400'
                        : 'bg-white/5 text-stone-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <SectionTitle>Lukisan Identitas Jepara (D3)</SectionTitle>
                {!isAdmin && <Lock className="w-3 h-3 text-stone-500 shrink-0" />}
              </div>
              <div className="space-y-1.5">
                {PAINTING_PRESETS.map((p) => {
                  const active = snapshot.paintingId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`painting-${p.id}`}
                      aria-pressed={active}
                      disabled={!isAdmin}
                      onClick={() => props.onSetPainting(p.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                        !isAdmin ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
                      } ${
                        active
                          ? 'bg-amber-500/15 border-amber-400/70 text-amber-100'
                          : 'bg-white/4 border-white/8 text-stone-200 hover:bg-white/8'
                      }`}
                    >
                      <div className="text-xs font-semibold">{p.label}</div>
                      <div className="text-[10.5px] text-stone-400 mt-0.5 leading-snug">
                        {p.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
              {!isAdmin && (
                <p className="text-[10.5px] text-stone-400 leading-snug">
                  Orientasi pintu &amp; lukisan mengikuti pengaturan admin secara real-time.
                </p>
              )}
            </section>

            <section className="space-y-3">
              <SectionTitle>Mekanisme &amp; Bongkar Pasang</SectionTitle>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Pecah Modul (Explode KD)</span>
                  <span className="font-mono text-amber-300 tabular-nums">{snapshot.explode}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={snapshot.explode}
                  onChange={(e) => props.onSetMechanical('explode', Number(e.target.value))}
                  className="stage-range w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Bukaan Pintu D0</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {Math.round(snapshot.d0Open * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(snapshot.d0Open * 100)}
                  onChange={(e) => props.onSetMechanical('d0Open', Number(e.target.value) / 100)}
                  className="stage-range w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Bukaan Pintu G1 (Dalam)</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {Math.round(snapshot.g1Open * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(snapshot.g1Open * 100)}
                  onChange={(e) => props.onSetMechanical('g1Open', Number(e.target.value) / 100)}
                  className="stage-range w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Posisi Sketsel Rotan</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {Math.round(snapshot.sketsel * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(snapshot.sketsel * 100)}
                  onChange={(e) => props.onSetMechanical('sketsel', Number(e.target.value) / 100)}
                  className="stage-range w-full"
                />
              </label>
            </section>

            <section className="space-y-2">
              <SectionTitle>Lapisan Visual &amp; Teknis TBJT</SectionTitle>
              <div className="grid grid-cols-1 gap-1.5">
                {TOGGLE_LIST.map((t) => {
                  const checked = snapshot.toggles[t.key];
                  return (
                    <button
                      key={t.key}
                      type="button"
                      data-testid={`toggle-${t.key}`}
                      aria-pressed={checked}
                      onClick={() => props.onSetToggle(t.key, !checked)}
                      className={`min-h-[34px] px-3 rounded-lg border flex items-center justify-between text-[11.5px] font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                        checked
                          ? t.group === 'tbjt'
                            ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                            : 'bg-amber-500/15 border-amber-400/50 text-amber-100'
                          : 'bg-white/4 border-white/8 text-stone-300 hover:bg-white/8'
                      }`}
                    >
                      <span>{t.label}</span>
                      <span className="font-mono text-[10px] uppercase">
                        {checked ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* === EDIT MODE === */}
        {snapshot.mode === 'edit' && (
          <>
            <section className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <Cloud className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-semibold text-stone-100">
                    {isAdmin ? 'Mode Admin Aktif' : 'Mode Lihat Saja'}
                  </div>
                  <p
                    data-testid="cloud-sync-label"
                    className={`text-[11px] leading-snug ${
                      props.syncStatus === 'error' ? 'text-rose-300' : 'text-stone-300'
                    }`}
                  >
                    {syncLabel}
                  </p>
                </div>
              </div>

              {!isAdmin ? (
                props.userEmail ? (
                  <div className="space-y-2 pt-1 border-t border-white/8">
                    <p className="text-[10.5px] text-stone-400 break-all">
                      Masuk sebagai <span className="text-stone-200">{props.userEmail}</span>.
                      Hanya akun admin yang dapat mengedit tata letak.
                    </p>
                    <button
                      type="button"
                      onClick={props.onSignOut}
                      className="w-full min-h-[38px] rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-stone-100 flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Keluar</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 pt-1 border-t border-white/8">
                    <p className="text-[10.5px] text-stone-400 leading-snug">
                      Perubahan dari admin tampil langsung di semua perangkat tanpa perlu login.
                    </p>
                    <button
                      type="button"
                      data-testid="btn-admin-login"
                      disabled={props.authLoading}
                      onClick={props.onSignIn}
                      className="w-full min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-stone-950 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{props.authLoading ? 'Memeriksa...' : 'Login Admin (Google)'}</span>
                    </button>
                  </div>
                )
              ) : (
                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/8">
                  <button
                    type="button"
                    data-testid="btn-cloud-save"
                    disabled={props.syncStatus === 'saving'}
                    onClick={props.onSave}
                    className="min-h-[38px] px-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-100 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{props.syncStatus === 'saving' ? 'Menyimpan...' : 'Simpan ke Cloud'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="btn-admin-logout"
                    onClick={props.onSignOut}
                    className="min-h-[38px] px-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-stone-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar</span>
                  </button>
                </div>
              )}
            </section>

            {isAdmin && (
            <>
            <section className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={props.onToggleDrag}
                className={`min-h-[36px] px-1.5 rounded-lg text-[10.5px] font-semibold flex flex-col items-center justify-center gap-0.5 border cursor-pointer ${
                  snapshot.dragMode
                    ? 'bg-amber-500 text-stone-950 border-amber-400'
                    : 'bg-white/5 text-stone-200 border-white/10'
                }`}
              >
                {snapshot.dragMode ? <Move className="w-3.5 h-3.5" /> : <RotateCw className="w-3.5 h-3.5" />}
                <span>{snapshot.dragMode ? 'Seret' : 'Putar'}</span>
              </button>
              <button
                type="button"
                onClick={props.onToggleSnap}
                className={`min-h-[36px] px-1.5 rounded-lg text-[10.5px] font-semibold flex flex-col items-center justify-center gap-0.5 border cursor-pointer ${
                  snapshot.snapGrid
                    ? 'bg-stone-700 text-amber-200 border-amber-400/40'
                    : 'bg-white/5 text-stone-300 border-white/10'
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5" />
                <span>Snap</span>
              </button>
              <button
                type="button"
                onClick={props.onUndo}
                disabled={snapshot.undoCount === 0}
                className="min-h-[36px] px-1.5 rounded-lg text-[10.5px] font-semibold flex flex-col items-center justify-center gap-0.5 bg-white/5 border border-white/10 text-stone-200 disabled:opacity-40 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={props.onSave}
                className="min-h-[36px] px-1.5 rounded-lg text-[10.5px] font-semibold flex flex-col items-center justify-center gap-0.5 bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan</span>
              </button>
            </section>

            <section className="space-y-2">
              <SectionTitle>Pilih Objek Panggung</SectionTitle>
              <select
                aria-label="Pilih objek untuk diedit"
                data-testid="edit-object-select"
                value={snapshot.selectedId || ''}
                onChange={(e) => props.onSelectItem(e.target.value)}
                className="w-full min-h-[38px] rounded-lg bg-[#141923] border border-white/15 px-2.5 text-xs text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
              >
                {snapshot.editableList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.group === 'set' ? '[Set] ' : item.group === 'actor' ? '[Aktor] ' : ''}
                    {item.name}
                  </option>
                ))}
              </select>
            </section>

            {sel && (
              <section className="space-y-3 rounded-xl bg-white/4 border border-white/10 p-3">
                <div className="space-y-2">
                  <label className="block space-y-1">
                    <span className="text-[10.5px] text-stone-400">Nama Label</span>
                    <input
                      type="text"
                      data-testid="edit-name-input"
                      value={sel.name}
                      onChange={(e) => props.onUpdateMeta({ name: e.target.value })}
                      className="w-full min-h-[34px] rounded-lg bg-[#141923] border border-white/12 px-2.5 text-xs text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10.5px] text-stone-400">Catatan Teknis</span>
                    <textarea
                      rows={2}
                      value={sel.desc}
                      onChange={(e) => props.onUpdateMeta({ desc: e.target.value })}
                      className="w-full rounded-lg bg-[#141923] border border-white/12 px-2.5 py-1.5 text-xs text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
                    />
                  </label>
                </div>

                {!sel.lockedPos ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['x', 'y', 'z'] as const).map((axis) => (
                        <label key={axis} className="block space-y-0.5">
                          <span className="text-[10px] uppercase text-stone-400 font-mono">
                            {axis} (m)
                          </span>
                          <input
                            type="number"
                            step="0.1"
                            value={sel[axis]}
                            onChange={(e) =>
                              props.onUpdateTransform({ [axis]: Number(e.target.value) || 0 })
                            }
                            className="w-full min-h-[32px] rounded-lg bg-[#141923] border border-white/12 px-2 text-xs font-mono text-stone-100 tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={props.onSnapToFloor}
                      className="w-full min-h-[32px] rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-[11px] font-medium text-stone-200 cursor-pointer"
                    >
                      Tempel ke Permukaan Lantai
                    </button>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span>Rotasi Y</span>
                        <span className="font-mono text-amber-300 tabular-nums">{sel.rotDeg}°</span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={sel.rotDeg}
                        onChange={(e) => props.onUpdateTransform({ rotDeg: Number(e.target.value) })}
                        className="stage-range w-full"
                      />
                    </label>
                  </div>
                ) : (
                  <p className="text-[11px] text-amber-200/80">
                    Posisi modul dinding terkunci. Gunakan toggle D0 Serong/Lurus di tab Panggung.
                  </p>
                )}

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span>Skala</span>
                    <span className="font-mono text-amber-300 tabular-nums">
                      {sel.scale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={200}
                    value={Math.round(sel.scale * 100)}
                    onChange={(e) =>
                      props.onUpdateTransform({ scale: Number(e.target.value) / 100 })
                    }
                    className="stage-range w-full"
                  />
                </label>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-stone-300">Warna Utama</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      aria-label="Warna objek"
                      data-testid="edit-color-input"
                      value={sel.color}
                      onChange={(e) => props.onUpdateColor(e.target.value)}
                      className="w-8 h-7 rounded cursor-pointer bg-transparent border border-white/20"
                    />
                    <button
                      type="button"
                      onClick={props.onResetColor}
                      className="min-h-[28px] px-2 rounded-md bg-white/6 hover:bg-white/12 text-[10.5px] text-stone-300 cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-white/8">
                  <button
                    type="button"
                    onClick={props.onToggleVisibility}
                    className="min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {sel.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{sel.visible ? 'Semb.' : 'Tampil'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={props.onDuplicate}
                    className="min-h-[34px] rounded-lg bg-white/6 hover:bg-white/12 text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin</span>
                  </button>
                  <button
                    type="button"
                    onClick={props.onDelete}
                    className="min-h-[34px] rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </section>
            )}

            <section className="space-y-2">
              <SectionTitle>Tambah Objek Baru</SectionTitle>
              <div className="grid grid-cols-4 gap-1.5">
                {CUSTOM_KINDS.map((ck) => (
                  <button
                    key={ck.kind}
                    type="button"
                    onClick={() => props.onAddCustom(ck.kind)}
                    className="min-h-[34px] px-1.5 rounded-lg bg-white/5 hover:bg-white/12 border border-white/8 text-[10.5px] font-medium flex items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-amber-400 shrink-0" />
                    <span className="truncate">{ck.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <SectionTitle>Palet Global Dinding &amp; Kayu</SectionTitle>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['wallTop', 'Dinding Atas'],
                    ['wallBot', 'Dinding Bawah'],
                    ['wood', 'Kayu / Kusen'],
                    ['canopy', 'Kanopi D0'],
                  ] as Array<[keyof WallColors, string]>
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white/4 border border-white/8 px-2.5 py-1.5"
                  >
                    <span className="text-[11px] text-stone-300 truncate">{label}</span>
                    <input
                      type="color"
                      value={snapshot.wallColors[key]}
                      onChange={(e) => props.onUpdateWallColors({ [key]: e.target.value })}
                      className="w-7 h-6 rounded cursor-pointer bg-transparent border border-white/20 shrink-0"
                    />
                  </label>
                ))}
              </div>
            </section>

            <section className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={props.onOpenJson}
                className="min-h-[36px] rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={props.onOpenReset}
                className="min-h-[36px] rounded-lg bg-rose-500/12 hover:bg-rose-500/22 border border-rose-400/30 text-rose-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Semua</span>
              </button>
            </section>
            </>
            )}
          </>
        )}

        {/* === TRUCK MODE === */}
        {snapshot.mode === 'truck' && (
          <>
            <section className="space-y-2">
              <SectionTitle>Skenario Angkut Mitsubishi L300</SectionTitle>
              <div className="grid grid-cols-2 gap-1.5">
                {(['A', 'B'] as TruckOption[]).map((opt) => {
                  const p = calcTruckPayload(opt);
                  const active = snapshot.truckOption === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      data-testid={`truck-opt-${opt}`}
                      aria-pressed={active}
                      onClick={() => props.onSetTruckOption(opt)}
                      className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? opt === 'A'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                            : 'bg-amber-500/20 border-amber-400 text-amber-100'
                          : 'bg-white/5 border-white/10 text-stone-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="text-xs font-semibold">
                        Opsi {opt} · {p.utilizationPct}%
                      </div>
                      <div className="text-[10.5px] opacity-80 font-mono tabular-nums">
                        {p.weightKg} kg
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="rounded-xl bg-white/4 border border-white/8 p-3 space-y-2">
                <div className="flex justify-between text-[11px] font-mono tabular-nums">
                  <span className="text-stone-300">Kapasitas Bak</span>
                  <span
                    className={
                      payload.barColor === 'emerald' ? 'text-emerald-300' : 'text-amber-300'
                    }
                  >
                    {payload.weightKg} / {payload.capacityKg} kg ({payload.utilizationPct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-black/50 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      payload.barColor === 'emerald' ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                    style={{ width: `${Math.min(100, payload.utilizationPct)}%` }}
                  />
                </div>
                <p className="text-[11px] text-stone-300 leading-relaxed">{payload.headline}</p>
              </div>
            </section>

            <section className="space-y-3">
              <SectionTitle>Kontrol Bak &amp; Lapisan</SectionTitle>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Pisahkan Lapisan Muatan</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {snapshot.truckExplode}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={snapshot.truckExplode}
                  onChange={(e) => props.onSetTruckExplode(Number(e.target.value))}
                  className="stage-range w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Pintu Bak Belakang</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {Math.round(snapshot.truckGate * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(snapshot.truckGate * 100)}
                  onChange={(e) => props.onSetTruckGate(Number(e.target.value) / 100)}
                  className="stage-range w-full"
                />
              </label>
            </section>

            <section className="space-y-2">
              <SectionTitle>Kamera Inspeksi Bak</SectionTitle>
              <div className="grid grid-cols-2 gap-1.5">
                {TRUCK_CAMS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => props.onSetTruckCamera(cam.id)}
                    className="min-h-[34px] px-2 rounded-lg bg-white/6 hover:bg-white/14 border border-white/8 text-[11px] font-medium cursor-pointer"
                  >
                    {cam.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <SectionTitle>Susunan Muatan</SectionTitle>
              <ul className="space-y-1.5">
                {payload.notes.map((n) => (
                  <li key={n} className="flex gap-2 text-[11.5px] text-stone-300 leading-snug">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        {/* === NOTES MODE === */}
        {snapshot.mode === 'notes' && (
          <>
            <section className="space-y-2">
              <SectionTitle>Checklist {act.shortLabel}</SectionTitle>
              <p className="text-[11px] text-amber-200/90 leading-snug">{act.title}</p>
              <ul className="space-y-1.5 rounded-xl bg-white/4 border border-white/8 p-3">
                {ACT_PROP_CHECKLIST[snapshot.act].map((line) => (
                  <li key={line} className="flex gap-2 text-[11.5px] text-stone-200 leading-snug">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-2">
              <SectionTitle>Keputusan Notulensi</SectionTitle>
              <div className="space-y-2">
                {NOTULEN_DECISIONS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl bg-white/4 border border-white/8 p-3 space-y-1"
                  >
                    <h4 className="text-xs font-semibold text-stone-100">{item.title}</h4>
                    <p className="text-[11px] text-stone-300/90 leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <SectionTitle>Spesifikasi Teater Arena TBJT</SectionTitle>
              <div className="rounded-xl bg-white/4 border border-white/8 p-3 space-y-2 text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="text-stone-400">Dimensi</span>
                  <span className="font-mono text-stone-100">
                    {TBJT_SPECS.arenaWidthM} m × {TBJT_SPECS.arenaDepthM} m
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-stone-400">Bancik</span>
                  <span className="text-stone-100 text-right">{TBJT_SPECS.bancik}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-stone-400">Level</span>
                  <span className="text-stone-100 text-right">{TBJT_SPECS.levels}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-stone-400">Audio</span>
                  <span className="text-stone-100 text-right">{TBJT_SPECS.soundMaxW}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-stone-400">Dimmer</span>
                  <span className="text-stone-100 text-right">{TBJT_SPECS.mixer}</span>
                </div>
                <div className="pt-2 border-t border-white/8 space-y-1.5">
                  {TBJT_SPECS.lights.map((l) => (
                    <div key={l.name} className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-stone-200">{l.name}</div>
                        <div className="text-[10.5px] text-stone-400">{l.note}</div>
                      </div>
                      <span className="font-mono text-amber-300 shrink-0 tabular-nums">
                        {l.qty} unit
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
