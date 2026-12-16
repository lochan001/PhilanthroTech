"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createWalletClient, custom, getAddress, http, type Address, type WalletClient } from "viem";
import { chain, isLocal } from "./chain";
import { DEMO_ACCOUNTS } from "./demo";

type Mode = "injected" | "demo";
interface Saved { mode: Mode; address: Address }
interface Eip1193 { request: (a: { method: string; params?: unknown[] }) => Promise<unknown>; on?: (e: string, f: (...a: never[]) => void) => void; removeListener?: (e: string, f: (...a: never[]) => void) => void }

declare global { interface Window { ethereum?: Eip1193 } }

interface WalletCtx {
  address?: Address; mode?: Mode; ready: boolean; walletClient?: WalletClient;
  connectInjected: () => Promise<void>; connectDemo: (a: Address) => void; disconnect: () => void;
  demoName?: string;
}
const Ctx = createContext<WalletCtx | null>(null);
const KEY = "pt_wallet_v1";

async function ensureChain(eth: Eip1193) {
  const hexId = `0x${chain.id.toString(16)}`;
  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hexId }] });
  } catch (e) {
    const code = (e as { code?: number }).code;
    if (code === 4902 || code === -32603) {
      await eth.request({
        method: "wallet_addEthereumChain",
        params: [{ chainId: hexId, chainName: chain.name, nativeCurrency: chain.nativeCurrency, rpcUrls: chain.rpcUrls.default.http, blockExplorerUrls: chain.blockExplorers ? [chain.blockExplorers.default.url] : undefined }],
      });
    } else throw e;
  }
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved | undefined>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const s = JSON.parse(raw) as Saved;
          if (s.mode === "demo" && isLocal) setSaved(s);
          if (s.mode === "injected" && window.ethereum) {
            const accs = (await window.ethereum.request({ method: "eth_accounts" })) as string[];
            if (accs[0]) setSaved({ mode: "injected", address: getAddress(accs[0]) });
          }
        }
      } catch { /* ignore */ }
      setReady(true);
    })();
  }, []);

  // follow account switches in the browser wallet
  useEffect(() => {
    if (saved?.mode !== "injected" || !window.ethereum?.on) return;
    const onAccounts = (accs: string[]) => {
      if (!accs[0]) { setSaved(undefined); localStorage.removeItem(KEY); }
      else { const s = { mode: "injected" as Mode, address: getAddress(accs[0]) }; setSaved(s); localStorage.setItem(KEY, JSON.stringify(s)); }
    };
    window.ethereum.on("accountsChanged", onAccounts as never);
    return () => window.ethereum?.removeListener?.("accountsChanged", onAccounts as never);
  }, [saved?.mode]);

  const persist = (s?: Saved) => { setSaved(s); if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); };

  const connectInjected = useCallback(async () => {
    const eth = window.ethereum;
    if (!eth) throw new Error("No browser wallet found. Install MetaMask, or use a demo account on the local network.");
    const accs = (await eth.request({ method: "eth_requestAccounts" })) as string[];
    await ensureChain(eth);
    persist({ mode: "injected", address: getAddress(accs[0]) });
  }, []);

  const connectDemo = useCallback((address: Address) => persist({ mode: "demo", address }), []);
  const disconnect = useCallback(() => persist(undefined), []);

  const walletClient = useMemo<WalletClient | undefined>(() => {
    if (!saved) return undefined;
    if (saved.mode === "demo") return createWalletClient({ account: saved.address, chain, transport: http() });
    if (typeof window === "undefined" || !window.ethereum) return undefined;
    return createWalletClient({ account: saved.address, chain, transport: custom(window.ethereum) });
  }, [saved]);

  const demoName = saved?.mode === "demo" ? DEMO_ACCOUNTS.find((d) => d.address === saved.address)?.name : undefined;

  const value: WalletCtx = { address: saved?.address, mode: saved?.mode, ready, walletClient, connectInjected, connectDemo, disconnect, demoName };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWallet() {
  const c = useContext(Ctx);
  if (!c) throw new Error("WalletProvider missing");
  return c;
}
