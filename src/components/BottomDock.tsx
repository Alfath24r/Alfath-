import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  FileText,
  PencilRuler,
  Truck,
} from 'lucide-react';
import { ACT_ORDER, ACTS } from '../stage/data';
import type { ActKey, AppMode } from '../stage/types';

interface BottomDockProps {
  mode: AppMode;
  act: ActKey;
  open: boolean;
  onToggleOpen: () => void;
  onChangeMode: (mode: AppMode) => void;
  onSelectAct: (act: ActKey) => void;
}

const MODE_ITEMS: Array<{ id: AppMode; label: string; icon: typeof Clapperboard }> = [
  { id: 'stage', label: 'Panggung', icon: Clapperboard },
  { id: 'edit', label: 'Edit', icon: PencilRuler },
  { id: 'truck', label: 'Bak L300', icon: Truck },
  { id: 'notes', label: 'Notulen', icon: FileText },
];

export function BottomDock({
  mode,
  act,
  open,
  onToggleOpen,
  onChangeMode,
  onSelectAct,
}: BottomDockProps) {
  return (
    <nav
      aria-label="Navigasi mode dan babak"
      className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 flex flex-col items-center px-2.5 pb-2.5 sm:pb-3.5"
    >
      {/* Collapse handle */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={open}
        data-testid="btn-toggle-dock"
        className="pointer-events-auto mb-1.5 min-h-[28px] px-3 rounded-t-lg rounded-b-sm bg-[#0c0f16]/90 border border-white/10 text-[11px] font-medium text-stone-300 hover:text-amber-200 flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
      >
        {open ? (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Sembunyikan</span>
          </>
        ) : (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Babak &amp; Mode</span>
          </>
        )}
      </button>

      {open && (
        <div className="pointer-events-auto w-full max-w-4xl rounded-2xl bg-[#0c0f16]/94 border border-white/12 p-1.5 shadow-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2">
          {/* Segmented mode switcher */}
          <div
            role="tablist"
            aria-label="Mode simulasi"
            className="flex items-center gap-1 bg-black/35 rounded-xl p-0.5 shrink-0 overflow-x-auto no-scrollbar"
          >
            {MODE_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  data-testid={`mode-${id}`}
                  onClick={() => onChangeMode(id)}
                  className={`min-h-[38px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                    active
                      ? 'bg-stone-100 text-stone-950 shadow-sm'
                      : 'text-stone-300 hover:text-white hover:bg-white/8'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden sm:block w-px h-6 bg-white/12 shrink-0" />

          {/* Act timeline */}
          <div
            role="group"
            aria-label="Linimasa babak pementasan"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-1 min-w-0"
          >
            {ACT_ORDER.map((actKey) => {
              const cfg = ACTS[actKey];
              const active = act === actKey && mode !== 'truck';
              return (
                <button
                  key={actKey}
                  type="button"
                  data-testid={`act-${actKey}`}
                  aria-pressed={active}
                  onClick={() => onSelectAct(actKey)}
                  className={`min-h-[38px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                    active
                      ? 'bg-amber-500 text-stone-950 shadow-sm'
                      : 'text-stone-200 hover:bg-white/10'
                  }`}
                >
                  {cfg.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}
