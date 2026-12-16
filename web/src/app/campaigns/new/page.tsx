"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { parseEther } from "viem";
import { ArrowLeft, BadgeCheck, Plus, Trash2, Wallet } from "lucide-react";
import { Button, EmptyState, Field, Input, LinkButton, Select, Skeleton, Textarea } from "@/components/ui";
import { ConnectModal } from "@/components/Header";
import { useNgo } from "@/lib/hooks";
import { useWallet } from "@/lib/wallet";
import { useTx } from "@/lib/tx";
import { CATEGORIES } from "@/lib/categories";
import { getCampaignCount } from "@/lib/data";
import { eth } from "@/lib/format";
import { NgoStatus } from "@/lib/types";

interface Row { title: string; amount: string }

export default function NewCampaign() {
  const { address, ready } = useWallet();
  const { data: ngo, isLoading } = useNgo(address);
  const send = useTx();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Education");
  const [desc, setDesc] = useState("");
  const [rows, setRows] = useState<Row[]>([{ title: "", amount: "" }, { title: "", amount: "" }]);
  const [busy, setBusy] = useState(false);
  const [connect, setConnect] = useState(false);

  const amounts = rows.map((r) => { try { return r.amount ? parseEther(r.amount) : 0n; } catch { return -1n; } });
  const total = amounts.reduce((a, b) => (b > 0n ? a + b : a), 0n);
  const valid = title.trim().length > 2 && rows.length > 0 && rows.every((r, i) => r.title.trim() && amounts[i] > 0n);

  if (!ready || isLoading) return <div className="container-page max-w-3xl py-10"><Skeleton className="h-96" /></div>;
  if (!address) return <div className="container-page py-16"><EmptyState icon={<Wallet className="h-6 w-6" />} title="Connect your wallet" text="Only verified NGOs can create campaigns." action={<Button variant="accent" onClick={() => setConnect(true)}>Connect wallet</Button>} /><ConnectModal open={connect} onClose={() => setConnect(false)} /></div>;
  if (ngo?.status !== NgoStatus.Verified) return <div className="container-page py-16"><EmptyState icon={<BadgeCheck className="h-6 w-6" />} title="Verification required" text={ngo?.status === NgoStatus.Pending ? "Your application is still being reviewed." : "Register your organisation first. A verifier must approve it before you can create campaigns."} action={<LinkButton href="/dashboard" variant="primary">Go to NGO workspace</LinkButton>} /></div>;

  const submit = async () => {
    setBusy(true);
    try {
      await send({ functionName: "createCampaign", args: [title.trim(), desc.trim(), category, rows.map((r) => r.title.trim()), amounts], pending: "Creating campaign…", success: "Campaign created" });
      const n = await getCampaignCount();
      router.push(`/campaign/${n - 1}`);
    } catch { /* toast */ } finally { setBusy(false); }
  };

  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <div className="container-page max-w-3xl py-10">
      <Link href="/dashboard" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
      <h1 className="text-3xl font-extrabold">Start a campaign</h1>
      <p className="mt-2 text-ink-500">Break your goal into milestones. Donors fund the campaign, and each milestone&apos;s instalment is released only after you submit proof and a verifier approves it.</p>

      <div className="card mt-8 space-y-6 p-6 sm:p-8">
        <Field label="Campaign title"><Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="e.g. Books and Benches for 12 Rural Schools" /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category"><Select value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Funding goal" hint="Calculated from your milestones."><Input readOnly value={eth(total)} className="bg-ink-50 font-bold" /></Field>
        </div>
        <Field label="Description" hint="What will the money do, and who benefits?"><Textarea value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={600} /></Field>

        <div>
          <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-ink-800">Milestones</p><span className="text-xs text-ink-500">{rows.length} of 10</span></div>
          <div className="space-y-3">
            {rows.map((r, i) => (
              <div key={i} className="flex items-start gap-3 rounded-xl bg-ink-50 p-3">
                <span className="mt-2.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-800 text-xs font-bold text-white">{i + 1}</span>
                <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_140px]">
                  <Input value={r.title} onChange={(e) => update(i, { title: e.target.value })} placeholder="What will be delivered?" aria-label={`Milestone ${i + 1} title`} />
                  <Input value={r.amount} inputMode="decimal" onChange={(e) => update(i, { amount: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="Amount (ETH)" aria-label={`Milestone ${i + 1} amount`} />
                </div>
                <button onClick={() => setRows((x) => x.filter((_, j) => j !== i))} disabled={rows.length === 1} className="mt-2 rounded-lg p-2 text-ink-400 hover:bg-white hover:text-red-600 disabled:opacity-30" aria-label="Remove milestone"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <Button variant="secondary" size="sm" className="mt-3" disabled={rows.length >= 10} onClick={() => setRows((r) => [...r, { title: "", amount: "" }])}><Plus className="h-4 w-4" /> Add milestone</Button>
        </div>

        <Button size="lg" variant="accent" className="w-full" disabled={!valid} loading={busy} onClick={submit}>Create campaign</Button>
      </div>
    </div>
  );
}
