"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Heart, Lock, PartyPopper } from "lucide-react";
import { formatEther, parseEther } from "viem";
import { Button, Input } from "./ui";
import { ConnectModal } from "./Header";
import { useWallet } from "@/lib/wallet";
import { useTx } from "@/lib/tx";
import { eth } from "@/lib/format";
import { getDonorDonations } from "@/lib/data";
import type { Campaign } from "@/lib/types";

const QUICK = ["0.1", "0.25", "0.5", "1"];

export function DonatePanel({ c }: { c: Campaign }) {
  const { address } = useWallet();
  const send = useTx();
  const [amount, setAmount] = useState("0.25");
  const [busy, setBusy] = useState(false);
  const [connect, setConnect] = useState(false);
  const [done, setDone] = useState<{ id: bigint; amt: string } | null>(null);
  const remaining = c.target - c.raised;

  let wei = 0n; let error = "";
  try { wei = parseEther(amount || "0"); } catch { error = "Enter a valid amount."; }
  if (!error && wei <= 0n) error = "Enter an amount above 0.";
  if (!error && wei > remaining) error = `Only ${eth(remaining)} is still needed.`;

  if (c.completed || remaining === 0n) {
    return <div className="rounded-2xl bg-leaf-50 p-5 text-center"><PartyPopper className="mx-auto h-7 w-7 text-leaf-600" /><p className="mt-2 font-bold text-leaf-700">{c.completed ? "Campaign completed" : "Fully funded"}</p><p className="mt-1 text-sm text-leaf-700/80">{c.completed ? "Every milestone has been verified and paid out." : "The target is reached. Funds are released as milestones are verified."}</p></div>;
  }

  if (done) {
    return (
      <div className="rounded-2xl bg-leaf-50 p-5 text-center">
        <Heart className="mx-auto h-7 w-7 fill-leaf-500 text-leaf-500" />
        <p className="mt-2 text-lg font-bold text-leaf-700">Thank you for donating {done.amt} ETH</p>
        <p className="mt-1 text-sm text-leaf-700/80">Your money is now held in escrow until milestones are verified.</p>
        <Link href={`/receipt/${done.id}`} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-leaf-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-leaf-700">View your receipt <ArrowRight className="h-4 w-4" /></Link>
        <button onClick={() => setDone(null)} className="mt-3 block w-full text-sm font-semibold text-leaf-700 underline">Donate again</button>
      </div>
    );
  }

  const donate = async () => {
    if (!address) { setConnect(true); return; }
    setBusy(true);
    try {
      await send({ functionName: "donate", args: [c.id], value: wei, pending: "Sending your donation…", success: "Donation received and locked in escrow" });
      const mine = await getDonorDonations(address);
      setDone({ id: mine[0].id, amt: amount });
    } catch { /* toast shown */ } finally { setBusy(false); }
  };

  return (
    <div>
      <label htmlFor="amt" className="text-sm font-semibold text-ink-800">Your donation (ETH, test network)</label>
      <Input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} className="mt-2 h-12 text-lg font-bold" aria-invalid={!!error} />
      <div className="mt-2.5 flex flex-wrap gap-2">
        {QUICK.filter((q) => parseEther(q) <= remaining).map((q) => (
          <button key={q} type="button" onClick={() => setAmount(q)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${amount === q ? "bg-ink-800 text-white" : "bg-ink-50 text-ink-700 hover:bg-ink-100"}`}>{q}</button>
        ))}
        <button type="button" onClick={() => setAmount(formatEther(remaining))} className="rounded-lg bg-ink-50 px-3 py-1.5 text-sm font-semibold text-ink-700 hover:bg-ink-100">Fund the rest</button>
      </div>
      {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
      <Button variant="accent" size="lg" className="mt-4 w-full" loading={busy} disabled={!!error} onClick={donate}>
        {address ? <>Donate {amount || "0"} ETH</> : "Connect wallet to donate"}
      </Button>
      <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-ink-500"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Held in a smart-contract escrow. The NGO is paid only after each milestone&apos;s proof is verified.</p>
      <ConnectModal open={connect} onClose={() => setConnect(false)} />
    </div>
  );
}
