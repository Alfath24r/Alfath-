import {
  ExternalLink,
  Grid3x3,
  Move,
  RotateCw,
  Save,
  SlidersHorizontal,
  Truck,
  Undo2,
  X,
} from 'lucide-react';
import { useMemo } from 'react';
import { ACTS } from '../stage/data';
import { calcTruckPayload } from '../stage/stageMath';
import type { StageEngineSnapshot } from '../stage/types';

interface TopBarProps {
  snapshot: StageEngineSnapshot;
  panelOpen: boolean;
  isAdmin: boolean;
  onTogglePanel: () => void;
  onToggleDrag: () => void;
  onToggleSnap: () => void;
  onUndo: () => void;
  onSave: () => void;
  onSetTruckOption: (opt: 'A' | 'B') => void;
  onToggleTruckGate: () => void;
}

export function TopBar({
  snapshot,
  panelOpen,
  isAdmin,
  onTogglePanel,
  onToggleDrag,
  onToggleSnap,
  onUndo,
  onSave,
  onSetTruckOption,
  onToggleTruckGate,
}: TopBarProps) {
  const act = ACTS[snapshot.act];
  const isTruck = snapshot.mode === 'truck';
  const isEdit = snapshot.mode === 'edit';
  const payload = calcTruckPayload(snapshot.truckOption);
  const d0Text = snapshot.d0Layout === 'serong' ? 'D0 Serong 45°' : 'D0 Lurus';
  const isEmbedded = useMemo(() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  }, []);
  const standaloneHref =
    typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-start justify-between gap-3 p-3 sm:p-4">
      {/* Unboxed editorial title with quiet scrim */}
      <div className="pointer-events-auto min-w-0 max-w-[68%] sm:max-w-xl rounded-xl bg-[#090b10]/80 px-3 py-2 border border-white/10 shadow-lg">
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <h1 className="font-display text-base sm:text-lg font-semibold tracking-tight text-stone-100 leading-none whitespace-nowrap">
            NAFS — TBJT Solo
          </h1>
          <span className="text-[11px] font-medium text-amber-300/95 whitespace-nowrap">
            {isTruck
              ? `Bak Mitsubishi L300 · ${payload.utilizationPct}%`
              : act.shortLabel}
          </span>
        </div>
        <p className="mt-1 text-[11px] sm:text-xs text-stone-300/90 truncate">
          {isTruck
            ? `${payload.weightKg} kg / ${payload.capacityKg} kg · Bak 243 × 160 cm`
            : `${act.periodLabel} · ${d0Text} · G1 Pintu Dalam`}
        </p>
        {!isTruck && act.flashbackCue && (
          <p className="mt-0.5 text-[10.5px] sm:text-[11px] text-amber-300/90 truncate">
            {act.flashbackCue}
          </p>
        )}
      </div>

      {/* Right actions */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
        {isEdit && isAdmin && (
          <div className="hidden md:flex items-center gap-1 rounded-xl bg-[#0c0f16]/92 border border-white/10 p-1 shadow-lg">
            <button
              type="button"
              onClick={onToggleDrag}
              className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                snapshot.dragMode
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
              title="Ubah mode klik-seret lantai vs putar kamera"
            >
              {snapshot.dragMode ? <Move className="w-3.5 h-3.5" /> : <RotateCw className="w-3.5 h-3.5" />}
              {snapshot.dragMode ? 'Seret ON' : 'Putar'}
            </button>
            <button
              type="button"
              onClick={onToggleSnap}
              className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                snapshot.snapGrid
                  ? 'bg-stone-700 text-amber-200'
                  : 'text-stone-300 hover:bg-white/10'
              }`}
              title="Snap posisi ke kisi 10 cm"
            >
              <Grid3x3 className="w-3.5 h-3.5" />
              10 cm
            </button>
            <button
              type="button"
              onClick={onUndo}
              disabled={snapshot.undoCount === 0}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-stone-200 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
              title="Batalkan langkah terakhir"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={onSave}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-emerald-300 hover:bg-emerald-500/15 flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
              title="Simpan tata letak ke browser"
            >
              <Save className="w-3.5 h-3.5" />
              Simpan
            </button>
          </div>
        )}

        {isTruck && (
          <div className="hidden sm:flex items-center gap-1 rounded-xl bg-[#0c0f16]/92 border border-white/10 p-1 shadow-lg">
            <button
              type="button"
              onClick={() => onSetTruckOption('A')}
              className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                snapshot.truckOption === 'A'
                  ? 'bg-emerald-500 text-stone-950'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              Opsi A · 23%
            </button>
            <button
              type="button"
              onClick={() => onSetTruckOption('B')}
              className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                snapshot.truckOption === 'B'
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              Opsi B · 64%
            </button>
            <button
              type="button"
              onClick={onToggleTruckGate}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-stone-200 hover:bg-white/10 flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
            >
              <Truck className="w-3.5 h-3.5" />
              {snapshot.truckGate > 0.5 ? 'Tutup Bak' : 'Buka Bak'}
            </button>
          </div>
        )}

        {isEmbedded && (
          <a
            href={standaloneHref}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="link-fullscreen"
            className="min-h-[40px] px-3 rounded-xl border border-white/15 bg-[#0c0f16]/92 text-xs font-semibold text-stone-200 hover:border-amber-400/50 hover:text-amber-200 flex items-center gap-1.5 transition whitespace-nowrap shrink-0 shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
            title="Buka simulasi di tab baru layar penuh"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Layar Penuh</span>
          </a>
        )}

        <button
          type="button"
          onClick={onTogglePanel}
          aria-expanded={panelOpen}
          data-testid="btn-toggle-panel"
          className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 shadow-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
            panelOpen
              ? 'bg-amber-500 text-stone-950 border-amber-400'
              : 'bg-[#0c0f16]/92 text-stone-100 border-white/15 hover:border-amber-400/50 hover:text-amber-200'
          }`}
        >
          {panelOpen ? (
            <>
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </>
          ) : (
            <>
              <SlidersHorizontal className="w-4 h-4" />
              <span>Kontrol</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
