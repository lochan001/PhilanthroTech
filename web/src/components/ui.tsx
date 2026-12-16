"use client";
import clsx from "clsx";
import { Loader2, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import Link from "next/link";
import { trustLabel } from "@/lib/format";

/* ------------------------------------------------------------------ Buttons */
type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent" | "light";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-ink-800 text-white hover:bg-ink-700 shadow-sm",
  accent: "bg-leaf-500 text-white hover:bg-leaf-600 shadow-sm",
  secondary: "bg-white text-ink-800 border border-ink-100 hover:bg-ink-50 shadow-sm",
  ghost: "text-ink-700 hover:bg-ink-50",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  light: "bg-white text-ink-800 hover:bg-ink-50 shadow-sm",
};
const SIZES = { sm: "h-9 px-3.5 text-sm", md: "h-11 px-5 text-sm", lg: "h-12 px-6 text-base" };

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; size?: keyof typeof SIZES; loading?: boolean }
export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={clsx("inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-55", VARIANTS[variant], SIZES[size], className)}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function LinkButton({ href, variant = "primary", size = "md", className, children }: { href: string; variant?: Variant; size?: keyof typeof SIZES; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={clsx("inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98]", VARIANTS[variant], SIZES[size], className)}>
      {children}
    </Link>
  );
}

/* ------------------------------------------------------------------ Badges */
type Tone = "ink" | "leaf" | "saffron" | "red" | "gray" | "blue";
const TONES: Record<Tone, string> = {
  ink: "bg-ink-50 text-ink-700 ring-ink-100",
  leaf: "bg-leaf-50 text-leaf-700 ring-leaf-100",
  saffron: "bg-saffron-50 text-saffron-600 ring-saffron-100",
  red: "bg-red-50 text-red-700 ring-red-100",
  gray: "bg-slate-100 text-slate-600 ring-slate-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-100",
};
export function Badge({ tone = "ink", children, icon, className }: { tone?: Tone; children: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", TONES[tone], className)}>
      {icon}{children}
    </span>
  );
}

/* ------------------------------------------------------------------ Progress */
export function ProgressBar({ value, released, className }: { value: number; released?: number; className?: string }) {
  return (
    <div className={clsx("relative h-2.5 w-full overflow-hidden rounded-full bg-ink-100", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="absolute inset-y-0 left-0 rounded-full bg-leaf-400/60 transition-all duration-700" style={{ width: `${value}%` }} />
      {released !== undefined && <div className="absolute inset-y-0 left-0 rounded-full bg-leaf-600 transition-all duration-700" style={{ width: `${released}%` }} />}
    </div>
  );
}

/* ------------------------------------------------------------------ Trust ring */
export function TrustRing({ score, size = 64, showLabel = false }: { score: number; size?: number; showLabel?: boolean }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const { label, tone } = trustLabel(score);
  const color = tone === "leaf" ? "#2E9E6B" : tone === "ink" ? "#2F5F9E" : tone === "saffron" ? "#F28C28" : "#DC2626";
  return (
    <div className="inline-flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E3EBF6" strokeWidth="6" />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} className="transition-all duration-700" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display font-bold text-ink-900" style={{ fontSize: size * 0.3 }}>{score}</span>
      </div>
      {showLabel && <span className="text-xs font-semibold" style={{ color }}>{label}</span>}
    </div>
  );
}

/* ------------------------------------------------------------------ Form fields */
export function Field({ label, hint, children, error }: { label: string; hint?: string; children: ReactNode; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink-800">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}
const inputCls = "w-full rounded-xl border border-ink-100 bg-white px-3.5 py-2.5 text-sm text-ink-900 shadow-sm placeholder:text-ink-400 focus:border-leaf-500 focus:outline-none focus:ring-2 focus:ring-leaf-500/25";
export function Input(props: InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={clsx(inputCls, props.className)} />; }
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className={clsx(inputCls, "min-h-[96px] resize-y", props.className)} />; }
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={clsx(inputCls, "pr-8", props.className)} />; }

/* ------------------------------------------------------------------ Modal */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  // Rendered in a portal: ancestors with backdrop-filter (the sticky header) would otherwise trap position:fixed.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink-950/55 backdrop-blur-sm" onClick={onClose} />
      <div className={clsx("relative max-h-[92vh] w-full animate-fadeUp overflow-y-auto rounded-t-3xl bg-white p-6 shadow-lift sm:rounded-3xl", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ Misc */
export function Skeleton({ className }: { className?: string }) { return <div className={clsx("skeleton", className)} />; }

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-100 bg-white/60 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-50 text-ink-600">{icon}</div>
      <p className="font-display text-base font-bold text-ink-900">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-ink-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, text, center }: { eyebrow?: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={clsx("mb-8 max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-leaf-600">{eyebrow}</p>}
      <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
      {text && <p className="mt-3 text-base leading-relaxed text-ink-500">{text}</p>}
    </div>
  );
}

export function ErrorBanner({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center">
      <p className="font-display text-lg font-bold">Cannot reach the blockchain network</p>
      <p className="max-w-md text-sm text-ink-500">Make sure your local node is running (<code className="rounded bg-ink-50 px-1.5 py-0.5">npm run node</code>) and the contract is deployed, then try again.</p>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
