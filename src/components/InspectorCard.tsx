import { PencilRuler, X } from 'lucide-react';
import type { EditableItemSnapshot } from '../stage/types';

interface InspectorCardProps {
  item: EditableItemSnapshot | null;
  isAdmin: boolean;
  onClose: () => void;
  onOpenEdit: () => void;
}

export function InspectorCard({ item, isAdmin, onClose, onOpenEdit }: InspectorCardProps) {
  if (!item) return null;

  return (
    <div
      data-testid="inspector-card"
      className="fixed left-3 bottom-28 sm:bottom-24 z-30 w-[calc(100vw-24px)] max-w-[300px] rounded-2xl bg-[#0c0f16]/95 border border-white/15 p-3.5 shadow-2xl space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-stone-100 truncate">{item.name}</h3>
          <p className="text-[10.5px] text-amber-300/90 truncate">{item.meta}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail objek"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <p className="text-[11px] text-stone-300 leading-relaxed">{item.desc}</p>
      {isAdmin ? (
        <button
          type="button"
          onClick={onOpenEdit}
          className="w-full min-h-[36px] rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <PencilRuler className="w-3.5 h-3.5" />
          <span>Ubah Posisi / Warna</span>
        </button>
      ) : (
        <p className="text-[10.5px] text-stone-400 border-t border-white/8 pt-2">
          Mode lihat saja · Perubahan admin tersinkron otomatis.
        </p>
      )}
    </div>
  );
}
