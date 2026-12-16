import { formatEther, type Address } from "viem";

export function fmtEth(wei: bigint, max = 4): string {
  const n = Number(formatEther(wei));
  return n.toLocaleString("en-US", { maximumFractionDigits: max });
}
export const eth = (wei: bigint, max = 4) => `${fmtEth(wei, max)} ETH`;
export const shortAddr = (a?: string) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
export const shortHash = (h?: string) => (h ? `${h.slice(0, 10)}…${h.slice(-6)}` : "");

export function pct(part: bigint, whole: bigint): number {
  if (whole === 0n) return 0;
  return Math.min(100, Math.round(Number((part * 10000n) / whole) / 100));
}

export function timeAgo(ts: bigint | number): string {
  const secs = Math.max(0, Math.floor(Date.now() / 1000) - Number(ts));
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;
  return fmtDate(ts);
}

export function fmtDate(ts: bigint | number, withTime = false): string {
  const d = new Date(Number(ts) * 1000);
  const date = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  if (!withTime) return date;
  return `${date}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

export const sameAddr = (a?: Address | string, b?: Address | string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

export function trustLabel(score: number): { label: string; tone: "leaf" | "ink" | "saffron" | "red" } {
  if (score >= 80) return { label: "Excellent", tone: "leaf" };
  if (score >= 60) return { label: "Good", tone: "ink" };
  if (score >= 40) return { label: "Fair", tone: "saffron" };
  return { label: "Low", tone: "red" };
}

export function proofHref(uri: string): string {
  if (uri.startsWith("ipfs://")) {
    const gw = process.env.NEXT_PUBLIC_IPFS_GATEWAY ?? "https://gateway.pinata.cloud/ipfs/";
    return gw + uri.slice(7);
  }
  return uri;
}
