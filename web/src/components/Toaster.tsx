"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, Loader2, X, XCircle } from "lucide-react";
import { explorerTx } from "@/lib/chain";
import { shortHash } from "@/lib/format";

type Kind = "loading" | "success" | "error";
interface Toast { id: number; kind: Kind; title: string; detail?: string; hash?: string }
interface Api {
  loading: (title: string, detail?: string) => number;
  update: (id: number, title: string, detail?: string) => void;
  success: (id: number | null, title: string, hash?: string) => void;
  error: (id: number | null, title: string) => void;
}
const Ctx = createContext<Api | null>(null);
let seq = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const remove = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const upsert = useCallback((t: Toast, autoClose?: number) => {
    setToasts((all) => (all.some((x) => x.id === t.id) ? all.map((x) => (x.id === t.id ? t : x)) : [...all, t]));
    if (autoClose) setTimeout(() => remove(t.id), autoClose);
  }, [remove]);

  const api = useMemo<Api>(() => ({
    loading: (title, detail) => { const id = seq++; upsert({ id, kind: "loading", title, detail }); return id; },
    update: (id, title, detail) => upsert({ id, kind: "loading", title, detail }),
    success: (id, title, hash) => upsert({ id: id ?? seq++, kind: "success", title, hash }, 6000),
    error: (id, title) => upsert({ id: id ?? seq++, kind: "error", title }, 8000),
  }), [upsert]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto flex w-full max-w-sm animate-toastIn items-start gap-3 rounded-xl border border-ink-100 bg-white p-3.5 shadow-lift">
            {t.kind === "loading" && <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-ink-600" />}
            {t.kind === "success" && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-leaf-500" />}
            {t.kind === "error" && <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-900">{t.title}</p>
              {t.detail && <p className="mt-0.5 text-xs text-ink-500">{t.detail}</p>}
              {t.hash && (
                <p className="mt-0.5 truncate font-mono text-xs text-ink-500">
                  Tx{" "}
                  {explorerTx(t.hash) ? <a className="text-ink-600 underline" href={explorerTx(t.hash)} target="_blank" rel="noreferrer">{shortHash(t.hash)}</a> : shortHash(t.hash)}
                </p>
              )}
            </div>
            <button onClick={() => remove(t.id)} className="rounded p-1 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Dismiss"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error("ToastProvider missing");
  return c;
}
