import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = 'Terjadi gangguan saat memuat atau menyinkronkan data.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        if (/permission/i.test(parsed.error)) {
          readable =
            'Akses perubahan ditolak. Pastikan kamu login dengan akun Google admin yang diizinkan.';
        } else if (/resource-exhausted|quota/i.test(parsed.error)) {
          readable =
            'Kuota harian database sementara penuh. Coba lagi nanti atau muat ulang halaman.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI Error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070a12] p-4">
          <div className="max-w-sm w-full rounded-2xl bg-[#111622] border border-rose-500/40 p-5 text-center space-y-3 shadow-2xl">
            <h2 className="font-display text-base font-semibold text-stone-100">
              Terjadi Kendala Aplikasi
            </h2>
            <p className="text-xs text-stone-300 leading-relaxed break-words">
              {this.state.message}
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
      );
    }
    return this.props.children;
  }
}
