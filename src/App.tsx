import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { InspectorCard } from './components/InspectorCard';
import { JsonModal, ResetModal } from './components/Modals';
import { SidePanel } from './components/SidePanel';
import { TopBar } from './components/TopBar';
import { WALL_DEFAULTS } from './stage/data';
import { StageEngine } from './stage/StageEngine';
import type {
  ActKey,
  AppMode,
  EditableItemSnapshot,
  StageEngineSnapshot,
} from './stage/types';

const INITIAL_SNAPSHOT: StageEngineSnapshot = {
  act: 'babak1',
  mode: 'stage',
  d0Layout: 'serong',
  paintingId: 'pesisir',
  explode: 0,
  d0Open: 0.25,
  g1Open: 0.28,
  sketsel: 0,
  dragMode: true,
  snapGrid: true,
  selectedId: null,
  selectedItem: null,
  editableList: [],
  wallColors: { ...WALL_DEFAULTS },
  toggles: {
    actorLabels: true,
    modLabels: false,
    beams: true,
    seams: false,
    actors: true,
    spikes: true,
    lightPlot: false,
    sightlines: false,
    proseniumMask: false,
  },
  truckOption: 'A',
  truckExplode: 0,
  truckGate: 0,
  undoCount: 0,
  webglError: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelsRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StageEngine | null>(null);
  const toastTimerRef = useRef<number>(0);

  const [snapshot, setSnapshot] = useState<StageEngineSnapshot>(INITIAL_SNAPSHOT);
  const [ready, setReady] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [inspected, setInspected] = useState<EditableItemSnapshot | null>(null);
  const [toast, setToast] = useState<{ msg: string; isErr: boolean } | null>(null);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonDraft, setJsonDraft] = useState('');
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const showToast = useCallback((msg: string, isErr = false) => {
    window.clearTimeout(toastTimerRef.current);
    setToast({ msg, isErr });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    const labels = labelsRef.current;
    if (!mount || !labels) return;

    const engine = new StageEngine(mount, labels, {
      onSnapshot: (snap) => {
        setSnapshot(snap);
        setReady(true);
      },
      onToast: showToast,
      onInspect: (item) => setInspected(item),
    });
    engineRef.current = engine;

    return () => {
      window.clearTimeout(toastTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast]);

  // Shortcut H to toggle HUD dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPanelOpen(false);
        setInspected(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleModeChange = (mode: AppMode) => {
    engineRef.current?.setMode(mode);
    if (mode === 'edit' || mode === 'truck' || mode === 'notes') {
      setPanelOpen(true);
    }
  };

  const handleSelectAct = (act: ActKey) => {
    if (snapshot.mode === 'truck') {
      engineRef.current?.setMode('stage');
    }
    engineRef.current?.applyAct(act);
  };

  const handleOpenJson = () => {
    if (!engineRef.current) return;
    setJsonDraft(engineRef.current.exportJsonString());
    setJsonModalOpen(true);
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#070a12]"
      data-act={snapshot.act}
      data-mode={snapshot.mode}
      data-d0={snapshot.d0Layout}
      data-painting={snapshot.paintingId}
    >
      {/* Dedicated empty Three.js WebGL mount */}
      <div ref={canvasMountRef} className="absolute inset-0 z-0" />

      {/* Projected 3D labels */}
      <div
        ref={labelsRef}
        className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      />

      {/* Subtle cinematic edge vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(2,4,10,0.46) 100%)',
        }}
      />

      {/* Loading overlay */}
      {!ready && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#070a12]">
          <div className="w-10 h-10 rounded-full border-3 border-amber-500/25 border-t-amber-400 animate-spin mb-3" />
          <p className="text-xs font-medium text-amber-200/90 tracking-wide">
            Merangkai Diorama Panggung NAFS...
          </p>
        </div>
      )}

      {/* WebGL error fallback */}
      {snapshot.webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070a12]/95 p-4">
          <div className="max-w-sm w-full rounded-2xl bg-[#111622] border border-rose-500/40 p-5 text-center space-y-3 shadow-2xl">
            <h2 className="font-display text-base font-semibold text-stone-100">
              Gagal Memuat Layar 3D
            </h2>
            <p className="text-xs text-stone-300 leading-relaxed break-words">
              {snapshot.webglError}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-xs transition cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-xl border text-xs font-medium shadow-xl max-w-[90vw] text-center ${
            toast.isErr
              ? 'bg-[#2a1216] border-rose-400/50 text-rose-100'
              : 'bg-[#101622] border-amber-400/45 text-amber-100'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Minimal Top HUD */}
      <TopBar
        snapshot={snapshot}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((p) => !p)}
        onToggleDrag={() => engineRef.current?.setDragMode(!snapshot.dragMode)}
        onToggleSnap={() => engineRef.current?.setSnapGrid(!snapshot.snapGrid)}
        onUndo={() => engineRef.current?.undo()}
        onSave={() => engineRef.current?.saveStateNow(true)}
        onSetTruckOption={(opt) => engineRef.current?.setTruckOption(opt)}
        onToggleTruckGate={() =>
          engineRef.current?.setTruckGate(snapshot.truckGate > 0.5 ? 0 : 1)
        }
      />

      {/* Slide-over Side Panel (closed by default on initial load) */}
      <SidePanel
        open={panelOpen}
        snapshot={snapshot}
        onClose={() => setPanelOpen(false)}
        onSetD0Layout={(layout) => engineRef.current?.setD0Layout(layout)}
        onSetPainting={(id) => engineRef.current?.setPainting(id)}
        onSetMechanical={(key, val) => engineRef.current?.setMechanical(key, val)}
        onSetToggle={(key, val) => engineRef.current?.setToggle(key, val)}
        onSetCameraPreset={(preset) => engineRef.current?.setCameraPreset(preset)}
        onSetTruckCamera={(preset) => engineRef.current?.setTruckCamera(preset)}
        onSetTruckOption={(opt) => engineRef.current?.setTruckOption(opt)}
        onSetTruckExplode={(val) => engineRef.current?.setTruckExplode(val)}
        onSetTruckGate={(val) => engineRef.current?.setTruckGate(val)}
        onToggleDrag={() => engineRef.current?.setDragMode(!snapshot.dragMode)}
        onToggleSnap={() => engineRef.current?.setSnapGrid(!snapshot.snapGrid)}
        onSelectItem={(id) => engineRef.current?.selectItem(id, false)}
        onUpdateMeta={(patch) => engineRef.current?.updateSelectedMeta(patch)}
        onUpdateTransform={(patch) => engineRef.current?.updateSelectedTransform(patch)}
        onSnapToFloor={() => engineRef.current?.snapSelectedToFloor()}
        onUpdateColor={(hex) => engineRef.current?.updateSelectedColor(hex)}
        onResetColor={() => engineRef.current?.resetSelectedColor()}
        onToggleVisibility={() => engineRef.current?.toggleSelectedVisibility()}
        onDuplicate={() => engineRef.current?.duplicateSelected()}
        onDelete={() => engineRef.current?.deleteSelected()}
        onAddCustom={(kind) => engineRef.current?.addCustomObject(kind)}
        onUpdateWallColors={(patch) => engineRef.current?.updateWallColors(patch)}
        onUndo={() => engineRef.current?.undo()}
        onSave={() => engineRef.current?.saveStateNow(true)}
        onOpenJson={handleOpenJson}
        onOpenReset={() => setResetModalOpen(true)}
      />

      {/* Quick Inspector card in Stage mode */}
      <InspectorCard
        item={snapshot.mode === 'stage' ? inspected : null}
        onClose={() => setInspected(null)}
        onOpenEdit={() => {
          setInspected(null);
          engineRef.current?.setMode('edit');
          setPanelOpen(true);
        }}
      />

      {/* Unified collapsible Bottom Dock */}
      <BottomDock
        mode={snapshot.mode}
        act={snapshot.act}
        open={dockOpen}
        onToggleOpen={() => setDockOpen((prev) => !prev)}
        onChangeMode={handleModeChange}
        onSelectAct={handleSelectAct}
      />

      {/* Modals */}
      <JsonModal
        open={jsonModalOpen}
        initialJson={jsonDraft}
        onClose={() => setJsonModalOpen(false)}
        onImport={(raw) => engineRef.current?.importJsonString(raw) ?? false}
        onNotify={(msg) => showToast(msg)}
      />
      <ResetModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={() => engineRef.current?.resetAllToDefault()}
      />
    </div>
  );
}
