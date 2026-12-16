import Link from "next/link";

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2E9E6B" /><stop offset="1" stopColor="#1F4A80" /></linearGradient></defs>
      <rect width="40" height="40" rx="11" fill="url(#lg)" />
      <path d="M20 29.5c-5.2-3.6-8.5-6.4-8.5-10.3 0-2.6 2-4.6 4.5-4.6 1.6 0 3.1.8 4 2.1.9-1.3 2.4-2.1 4-2.1 2.5 0 4.5 2 4.5 4.6 0 3.9-3.3 6.7-8.5 10.3z" fill="#fff" />
      <path d="M13 31.5h14" stroke="#F6A857" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="PhilanthroTech home">
      <LogoMark />
      <span className={`font-display text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-ink-900"}`}>
        Philanthro<span className="text-leaf-500">Tech</span>
      </span>
    </Link>
  );
}
