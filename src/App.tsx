import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InspectorCard } from './components/InspectorCard';
import { JsonModal, ResetModal } from './components/Modals';
import { SidePanel, type SyncStatus } from './components/SidePanel';
import { TopBar } from './components/TopBar';
import { auth, signInWithGoogle, signOutUser, testConnection } from './firebase';
import {
  checkIsAdmin,
  computeStageHash,
  isQuotaExceededError,
  saveStageStateToCloud,
  subscribeStageState,
} from './stage/cloudSync';
import { WALL_DEFAULTS } from './stage/data';
import { StageEngine } from './stage/StageEngine';
import type {
  ActKey,
  AppMode,
  EditableItemSnapshot,
  SerializedStageState,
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

function StageApp() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelsRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StageEngine | null>(null);
  const toastTimerRef = useRef<number>(0);

  // Cloud sync refs (prevent write loops, no-op writes, and stale closures)
  const authUserRef = useRef<User | null>(null);
  const isAdminRef = useRef<boolean>(false);
  const cloudReadyRef = useRef<boolean>(false);
  const hasCloudDocRef = useRef<boolean>(false);
  const lastSyncedHashRef = useRef<string | null>(null);
  const saveTimerRef = useRef<number>(0);

  const [snapshot, setSnapshot] = useState<StageEngineSnapshot>(INITIAL_SNAPSHOT);
  const [ready, setReady] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [inspected, setInspected] = useState<EditableItemSnapshot | null>(null);
  const [toast, setToast] = useState<{ msg: string; isErr: boolean } | null>(null);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonDraft, setJsonDraft] = useState('');
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [hasCloudDoc, setHasCloudDoc] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [lastSyncMs, setLastSyncMs] = useState<number | null>(null);
  const [syncErrorMsg, setSyncErrorMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string, isErr = false) => {
    window.clearTimeout(toastTimerRef.current);
    setToast({ msg, isErr });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const flushCloudSave = useCallback(
    async (state: SerializedStageState, notifySuccess = false) => {
      const user = authUserRef.current;
      if (!isAdminRef.current || !user || !cloudReadyRef.current) {
        return;
      }
      const nextHash = computeStageHash(state);
      if (hasCloudDocRef.current && nextHash === lastSyncedHashRef.current) {
        setSyncStatus('synced');
        if (notifySuccess) showToast('Semua perubahan sudah tersinkron di cloud.');
        return;
      }

      setSyncStatus('saving');
      setSyncErrorMsg(null);
      try {
        const savedHash = await saveStageStateToCloud(
          state,
          user,
          hasCloudDocRef.current,
        );
        hasCloudDocRef.current = true;
        lastSyncedHashRef.current = savedHash;
        setHasCloudDoc(true);
        setSyncStatus('synced');
        setLastSyncMs(Date.now());
        if (notifySuccess) showToast('Tata letak tersimpan & tersinkron ke semua perangkat.');
      } catch (err) {
        setSyncStatus('error');
        if (isQuotaExceededError(err)) {
          const msg =
            'Kuota harian database sementara penuh. Coba lagi nanti setelah reset harian.';
          setSyncErrorMsg(msg);
          showToast(msg, true);
        } else {
          const msg = 'Gagal menyimpan ke cloud. Pastikan akun admin & koneksi stabil.';
          setSyncErrorMsg(msg);
          showToast(msg, true);
        }
      }
    },
    [showToast],
  );

  const scheduleCloudSave = useCallback(
    (state: SerializedStageState) => {
      if (!isAdminRef.current || !authUserRef.current || !cloudReadyRef.current) {
        return;
      }
      const nextHash = computeStageHash(state);
      if (hasCloudDocRef.current && nextHash === lastSyncedHashRef.current) {
        return;
      }
      setSyncStatus('unsaved');
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = 0;
        void flushCloudSave(state, false);
      }, 1300);
    },
    [flushCloudSave],
  );

  // Mount 3D engine once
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
      onStateChange: scheduleCloudSave,
    });
    engine.setReadOnly(!isAdminRef.current);
    engineRef.current = engine;

    return () => {
      window.clearTimeout(toastTimerRef.current);
      window.clearTimeout(saveTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast, scheduleCloudSave]);

  // One-time Firebase connection probe + Auth listener
  useEffect(() => {
    void testConnection();
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      authUserRef.current = user;
      setAuthUser(user);
      if (!user) {
        isAdminRef.current = false;
        setIsAdmin(false);
        engineRef.current?.setReadOnly(true);
        setAuthLoading(false);
        return;
      }
      const admin = await checkIsAdmin(user);
      isAdminRef.current = admin;
      setIsAdmin(admin);
      engineRef.current?.setReadOnly(!admin);
      setAuthLoading(false);
    });
    return () => unsubAuth();
  }, []);

  // Real-time public single-document subscription (viewers + admin)
  useEffect(() => {
    const unsubStage = subscribeStageState(
      (payload) => {
        cloudReadyRef.current = true;
        hasCloudDocRef.current = true;
        setHasCloudDoc(true);
        setSyncErrorMsg(null);
        setLastSyncMs(payload.updatedAtMs);

        // Skip overwriting active local admin edits while debounce timer is pending
        if (saveTimerRef.current !== 0) {
          return;
        }

        if (payload.hash !== lastSyncedHashRef.current) {
          lastSyncedHashRef.current = payload.hash;
          engineRef.current?.applyExternalState(payload.state);
        }
        setSyncStatus('synced');
      },
      () => {
        cloudReadyRef.current = true;
        hasCloudDocRef.current = false;
        setHasCloudDoc(false);
        setSyncStatus('unsaved');
      },
      (err) => {
        cloudReadyRef.current = true;
        setSyncStatus('error');
        if (isQuotaExceededError(err)) {
          setSyncErrorMsg('Kuota harian database sementara penuh.');
        } else {
          setSyncErrorMsg('Tidak dapat terhubung ke cloud saat ini.');
        }
      },
    );
    return () => unsubStage();
  }, []);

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

  const handleForceSaveCloud = () => {
    const engine = engineRef.current;
    if (!engine) return;
    window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = 0;
    engine.saveStateNow(false);
    void flushCloudSave(engine.getSerializedState(), true);
  };

  const handleSignInAdmin = async () => {
    setAuthLoading(true);
    try {
      const user = await signInWithGoogle();
      const admin = await checkIsAdmin(user);
      authUserRef.current = user;
      isAdminRef.current = admin;
      setAuthUser(user);
      setIsAdmin(admin);
      engineRef.current?.setReadOnly(!admin);
      if (admin) {
        showToast('Login admin berhasil. Editanmu akan tersinkron ke semua perangkat.');
      } else {
        showToast('Akun ini hanya memiliki akses lihat saja.', true);
      }
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // user dismissed popup quietly
      } else if (code === 'auth/popup-blocked') {
        showToast('Popup login diblokir browser. Izinkan popup untuk login admin.', true);
      } else {
        showToast('Gagal login dengan Google. Coba lagi.', true);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOutAdmin = async () => {
    window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = 0;
    await signOutUser();
    authUserRef.current = null;
    isAdminRef.current = false;
    setAuthUser(null);
    setIsAdmin(false);
    engineRef.current?.setReadOnly(true);
    showToast('Keluar dari mode admin.');
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#070a12]"
      data-act={snapshot.act}
      data-mode={snapshot.mode}
      data-d0={snapshot.d0Layout}
      data-painting={snapshot.paintingId}
      data-admin={isAdmin ? 'true' : 'false'}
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
        isAdmin={isAdmin}
        onTogglePanel={() => setPanelOpen((p) => !p)}
        onToggleDrag={() => engineRef.current?.setDragMode(!snapshot.dragMode)}
        onToggleSnap={() => engineRef.current?.setSnapGrid(!snapshot.snapGrid)}
        onUndo={() => engineRef.current?.undo()}
        onSave={handleForceSaveCloud}
        onSetTruckOption={(opt) => engineRef.current?.setTruckOption(opt)}
        onToggleTruckGate={() =>
          engineRef.current?.setTruckGate(snapshot.truckGate > 0.5 ? 0 : 1)
        }
      />

      {/* Slide-over Side Panel (closed by default on initial load) */}
      <SidePanel
        open={panelOpen}
        snapshot={snapshot}
        isAdmin={isAdmin}
        authLoading={authLoading}
        userEmail={authUser?.email ?? null}
        syncStatus={syncStatus}
        hasCloudDoc={hasCloudDoc}
        lastSyncMs={lastSyncMs}
        syncErrorMsg={syncErrorMsg}
        onSignIn={handleSignInAdmin}
        onSignOut={handleSignOutAdmin}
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
        onSave={handleForceSaveCloud}
        onOpenJson={handleOpenJson}
        onOpenReset={() => setResetModalOpen(true)}
      />

      {/* Quick Inspector card in Stage mode */}
      <InspectorCard
        item={snapshot.mode === 'stage' ? inspected : null}
        isAdmin={isAdmin}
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

export default function App() {
  return (
    <ErrorBoundary>
      <StageApp />
    </ErrorBoundary>
  );
}
