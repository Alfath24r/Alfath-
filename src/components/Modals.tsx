import { Copy, RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface JsonModalProps {
  open: boolean;
  initialJson: string;
  onClose: () => void;
  onImport: (raw: string) => boolean;
  onNotify: (msg: string) => void;
}

export function JsonModal({
  open,
  initialJson,
  onClose,
  onImport,
  onNotify,
}: JsonModalProps) {
  const [text, setText] = useState(initialJson);

  useEffect(() => {
    if (open) setText(initialJson);
  }, [open, initialJson]);

  if (!open) return null;

  const handleCopy = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => onNotify('JSON disalin ke clipboard.'))
        .catch(() => fallbackCopy(text, onNotify));
    } else {
      fallbackCopy(text, onNotify);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ekspor atau Impor Tata Letak JSON"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0e121b] border border-white/15 p-4 sm:p-5 shadow-2xl space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-stone-100">
            Ekspor / Impor JSON
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-stone-400">
          Salin konfigurasi saat ini untuk cadangan atau tempel JSON dari perangkat lain.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          className="w-full rounded-xl bg-[#07090f] border border-white/12 p-3 text-[11px] font-mono text-stone-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        />
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[38px] px-3.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-stone-100 flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Salin</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onImport(text)) onClose();
            }}
            className="min-h-[38px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-stone-950 cursor-pointer"
          >
            Terapkan JSON
          </button>
        </div>
      </div>
    </div>
  );
}

function fallbackCopy(value: string, onNotify: (msg: string) => void) {
  const ta = document.createElement('textarea');
  ta.value = value;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    onNotify('JSON disalin ke clipboard.');
  } catch {
    onNotify('Tidak dapat menyalin otomatis. Pilih teks lalu tekan Ctrl+C.');
  }
  document.body.removeChild(ta);
}

interface ResetModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ResetModal({ open, onClose, onConfirm }: ResetModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reset tata letak panggung"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#0e121b] border border-rose-500/35 p-5 shadow-2xl space-y-3">
        <h2 className="font-display text-base font-semibold text-stone-100">
          Reset Panggung ke Default?
        </h2>
        <p className="text-xs text-stone-300 leading-relaxed">
          Semua objek tambahan, pergeseran posisi, warna dinding, dan pilihan lukisan akan
          dikembalikan ke setelan awal (D0 Serong 45°).
        </p>
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-3.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-stone-200 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="min-h-[38px] px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-xs font-semibold text-stone-950 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
