"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ChevronDown, FlaskConical, LayoutDashboard, LogOut, Menu, ShieldCheck, Wallet, X, UserRound, Building2 } from "lucide-react";
import { formatEther } from "viem";
import { Logo } from "./Logo";
import { Badge, Button, Modal } from "./ui";
import { useWallet } from "@/lib/wallet";
import { useBalance, useIsVerifier, useNgo } from "@/lib/hooks";
import { chainLabel, isLocal } from "@/lib/chain";
import { DEMO_ACCOUNTS } from "@/lib/demo";
import { shortAddr } from "@/lib/format";
import { NgoStatus } from "@/lib/types";
import { useToast } from "./Toaster";

const NAV = [
  { href: "/campaigns", label: "Campaigns" },
  { href: "/ngos", label: "Verified NGOs" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/dashboard", label: "Dashboard" },
];

export function useRole() {
  const { address } = useWallet();
  const { data: verifier } = useIsVerifier(address);
  const { data: ngo } = useNgo(address);
  if (!address) return { label: undefined as string | undefined, tone: "ink" as const };
  if (verifier) return { label: "Verifier", tone: "blue" as const };
  if (ngo && ngo.status !== NgoStatus.None) return { label: ngo.status === NgoStatus.Verified ? "NGO" : ngo.status === NgoStatus.Pending ? "NGO (pending)" : "NGO (rejected)", tone: "leaf" as const };
  return { label: "Donor", tone: "ink" as const };
}

export function ConnectModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { connectInjected, connectDemo } = useWallet();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const roleIcon = (r: string) => (r === "Verifier" ? <ShieldCheck className="h-4 w-4" /> : r === "Donor" ? <UserRound className="h-4 w-4" /> : <Building2 className="h-4 w-4" />);

  return (
    <Modal open={open} onClose={onClose} title="Connect your wallet" wide={isLocal}>
      <p className="mb-4 text-sm text-ink-500">Your wallet is your identity on PhilanthroTech. We never see your keys.</p>
      <Button
        variant="primary" size="lg" className="w-full" loading={busy}
        onClick={async () => {
          setBusy(true);
          try { await connectInjected(); onClose(); } catch (e) { toast.error(null, (e as Error).message); } finally { setBusy(false); }
        }}
      >
        <Wallet className="h-5 w-5" /> Connect MetaMask / browser wallet
      </Button>

      {isLocal && (
        <div className="mt-6">
          <div className="mb-3 flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-saffron-600" />
            <p className="text-sm font-bold text-ink-800">Demo accounts (local test network)</p>
          </div>
          <p className="mb-3 text-xs text-ink-500">Try each role without installing a wallet. These are public test accounts and only work on the local network.</p>
          <div className="grid max-h-72 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((d) => (
              <button key={d.address} onClick={() => { connectDemo(d.address); onClose(); }} className="flex items-start gap-3 rounded-xl border border-ink-100 p-3 text-left transition hover:border-leaf-500 hover:bg-leaf-50/50">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink-700">{roleIcon(d.role)}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink-900">{d.name}</span>
                  <span className="block text-xs text-ink-500">{d.hint}</span>
                  <span className="block font-mono text-[11px] text-ink-400">{shortAddr(d.address)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

export function Header() {
  const pathname = usePathname();
  const { address, disconnect, demoName, ready } = useWallet();
  const { data: bal } = useBalance(address);
  const role = useRole();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [connect, setConnect] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(false); setMenu(false); }, [pathname]);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-ink-100/80 bg-white/85 backdrop-blur-lg">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => {
              const active = n.href !== "/#how-it-works" && pathname.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} className={clsx("rounded-lg px-3 py-2 text-sm font-semibold transition", active ? "bg-ink-50 text-ink-900" : "text-ink-500 hover:bg-ink-50 hover:text-ink-900")}>{n.label}</Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden items-center gap-1.5 rounded-full bg-saffron-50 px-3 py-1.5 text-xs font-semibold text-saffron-600 ring-1 ring-inset ring-saffron-100 lg:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-saffron-500" /> {chainLabel} · no real money
          </span>

          {ready && !address && <Button variant="accent" size="sm" onClick={() => setConnect(true)}><Wallet className="h-4 w-4" /> Connect wallet</Button>}
          {address && (
            <div className="relative" ref={ref}>
              <button onClick={() => setMenu((v) => !v)} className="flex items-center gap-2 rounded-xl border border-ink-100 bg-white py-1.5 pl-2 pr-2.5 shadow-sm transition hover:bg-ink-50" aria-haspopup="menu" aria-expanded={menu}>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-leaf-500 to-ink-600 text-xs font-bold text-white">{(demoName ?? address).slice(demoName ? 0 : 2, demoName ? 1 : 4).toUpperCase()}</span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[9rem] truncate text-xs font-bold leading-tight text-ink-900">{demoName ?? shortAddr(address)}</span>
                  <span className="block text-[11px] leading-tight text-ink-500">{bal !== undefined ? `${Number(formatEther(bal)).toLocaleString("en-US", { maximumFractionDigits: 2 })} ETH` : "…"}</span>
                </span>
                <ChevronDown className="h-4 w-4 text-ink-400" />
              </button>
              {menu && (
                <div className="absolute right-0 mt-2 w-64 animate-fadeUp overflow-hidden rounded-2xl border border-ink-100 bg-white p-1.5 shadow-lift" role="menu">
                  <div className="px-3 py-2.5">
                    <p className="truncate text-sm font-bold">{demoName ?? "Connected wallet"}</p>
                    <p className="font-mono text-xs text-ink-500">{shortAddr(address)}</p>
                    {role.label && <Badge tone={role.tone} className="mt-2">{role.label}</Badge>}
                  </div>
                  <Link href="/dashboard" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50" role="menuitem"><LayoutDashboard className="h-4 w-4" /> My dashboard</Link>
                  {isLocal && <button onClick={() => { setMenu(false); setConnect(true); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50" role="menuitem"><FlaskConical className="h-4 w-4" /> Switch account</button>}
                  <button onClick={() => { disconnect(); setMenu(false); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50" role="menuitem"><LogOut className="h-4 w-4" /> Disconnect</button>
                </div>
              )}
            </div>
          )}

          <button className="rounded-lg p-2 text-ink-700 hover:bg-ink-50 md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-ink-100 bg-white px-4 py-3 md:hidden" aria-label="Mobile">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50">{n.label}</Link>)}
        </nav>
      )}
      <ConnectModal open={connect} onClose={() => setConnect(false)} />
    </header>
  );
}
