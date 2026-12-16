"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { AlertTriangle, BadgeCheck, Building2, CheckCircle2, Clock, FlaskConical, HandCoins, LayoutDashboard, Plus, Receipt, ScanSearch, ShieldCheck, ShieldX, Upload, Wallet } from "lucide-react";
import { Badge, Button, EmptyState, Field, Input, LinkButton, ProgressBar, Skeleton, Textarea, TrustRing } from "@/components/ui";
import { ConnectModal, useRole } from "@/components/Header";
import { ReviewModal, SubmitProofModal } from "@/components/Milestones";
import { useCampaign, useCampaigns, useDonorDonations, useIsVerifier, useMilestones, useNgo, useNgoCampaignIds, useNgos, usePendingReviews, useTrust } from "@/lib/hooks";
import { useWallet } from "@/lib/wallet";
import { useTx } from "@/lib/tx";
import { eth, fmtDate, pct, shortAddr, timeAgo } from "@/lib/format";
import { milestoneUiState, type ReviewItem } from "@/lib/data";
import { NgoStatus, type Campaign, type Milestone } from "@/lib/types";
import { isLocal } from "@/lib/chain";
import { CampaignCover } from "@/components/CampaignCard";

type Tab = "donations" | "ngo" | "verifier";

/* ------------------------------------------------------------------ Donations */
function DonationsTab() {
  const { address } = useWallet();
  const { data: donations, isLoading } = useDonorDonations(address);
  const { data: campaigns } = useCampaigns();
  const total = (donations ?? []).reduce((a, d) => a + d.amount, 0n);
  if (isLoading) return <Skeleton className="h-48" />;
  if (!donations?.length) return <EmptyState icon={<HandCoins className="h-6 w-6" />} title="No donations yet" text="When you donate, every receipt appears here with a QR code anyone can verify." action={<LinkButton href="/campaigns" variant="accent">Browse campaigns</LinkButton>} />;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5"><p className="text-sm text-ink-500">Total donated</p><p className="font-display text-3xl font-extrabold">{eth(total)}</p></div>
        <div className="card p-5"><p className="text-sm text-ink-500">Donations</p><p className="font-display text-3xl font-extrabold">{donations.length}</p></div>
      </div>
      <div className="card divide-y divide-ink-100 overflow-hidden">
        {donations.map((d) => {
          const c = campaigns?.find((x) => x.id === d.campaignId);
          return (
            <div key={String(d.id)} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0"><p className="truncate font-semibold">{c?.title ?? `Campaign #${d.campaignId}`}</p><p className="text-xs text-ink-500">{fmtDate(d.timestamp, true)} · receipt #{String(d.id).padStart(5, "0")}</p></div>
              <div className="flex items-center gap-3"><span className="font-bold">{eth(d.amount)}</span><Link href={`/receipt/${d.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-ink-50 px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-ink-100"><Receipt className="h-3.5 w-3.5" /> Receipt</Link></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ NGO */
function RegisterNgo({ rejected }: { rejected: boolean }) {
  const send = useTx();
  const [name, setName] = useState(""); const [reg, setReg] = useState(""); const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const ok = name.trim().length > 1 && reg.trim().length > 2;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="card p-6 sm:p-8">
        <h2 className="text-xl font-bold">{rejected ? "Re-apply as an NGO" : "Register your organisation"}</h2>
        <p className="mt-1 text-sm text-ink-500">A platform verifier reviews every application before you can start campaigns.</p>
        {rejected && <div className="mt-4 flex gap-2.5 rounded-xl bg-red-50 p-3.5 text-sm text-red-700"><ShieldX className="mt-0.5 h-4 w-4 shrink-0" /> Your last application was not approved. Update your details and apply again.</div>}
        <div className="mt-6 space-y-5">
          <Field label="Organisation name"><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. Asha Kiran Education Trust" /></Field>
          <Field label="Registration number" hint="Trust / society / Section 8 registration number."><Input value={reg} onChange={(e) => setReg(e.target.value)} maxLength={40} placeholder="e.g. KA/TRUST/2016/0418" /></Field>
          <Field label="What does your organisation do?"><Textarea value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={400} placeholder="A short description donors will see on your profile." /></Field>
          <Button size="lg" variant="accent" className="w-full" disabled={!ok} loading={busy} onClick={async () => { setBusy(true); try { await send({ functionName: "registerNgo", args: [name.trim(), reg.trim(), desc.trim()], pending: "Submitting your application…", success: "Application submitted for review" }); } catch { /* toast */ } finally { setBusy(false); } }}>Submit application</Button>
        </div>
      </div>
      <div className="space-y-4">
        {[["Verification", "A verifier reviews your details before you can raise funds."], ["Escrow", "Donations are locked in the contract, not sent to your wallet."], ["Milestones", "Submit proof for each milestone to receive its instalment."]].map(([t, d], i) => (
          <div key={t} className="card flex gap-4 p-5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-leaf-50 font-bold text-leaf-700">{i + 1}</span><div><p className="font-bold">{t}</p><p className="mt-0.5 text-sm text-ink-500">{d}</p></div></div>
        ))}
      </div>
    </div>
  );
}

function NgoCampaignRow({ id, onProof }: { id: bigint; onProof: (c: Campaign, i: number, m: Milestone) => void }) {
  const { data: c } = useCampaign(Number(id));
  const { data: ms } = useMilestones(Number(id));
  if (!c || !ms) return <Skeleton className="h-28" />;
  const actions = ms.map((m, i) => ({ m, i, s: milestoneUiState(ms, i) })).filter((x) => x.s === "open" || x.s === "changes");
  const next = actions[0];
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <CampaignCover category={c.category} className="hidden h-16 w-16 shrink-0 rounded-xl sm:block" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><Link href={`/campaign/${c.id}`} className="truncate font-bold hover:underline">{c.title}</Link>{c.completed && <Badge tone="leaf">Completed</Badge>}</div>
          <ProgressBar value={pct(c.raised, c.target)} released={pct(c.released, c.target)} className="mt-2.5" />
          <p className="mt-1.5 text-xs text-ink-500">{eth(c.raised)} raised · {eth(c.released)} released · {ms.filter((m) => m.status === 2).length}/{ms.length} milestones</p>
        </div>
        {next && !c.completed && (
          <Button size="sm" variant={next.s === "changes" ? "danger" : "accent"} onClick={() => onProof(c, next.i, next.m)}><Upload className="h-4 w-4" /> {next.s === "changes" ? "Fix and resubmit" : `Submit proof: M${next.i + 1}`}</Button>
        )}
        {!next && !c.completed && ms.some((m) => m.status === 1) && <Badge tone="saffron" icon={<ScanSearch className="h-3.5 w-3.5" />}>Awaiting verifier</Badge>}
      </div>
    </div>
  );
}

function NgoTab() {
  const { address } = useWallet();
  const { data: ngo, isLoading } = useNgo(address);
  const { data: trust } = useTrust(address);
  const { data: ids } = useNgoCampaignIds(address);
  const [proof, setProof] = useState<{ c: Campaign; i: number; m: Milestone } | null>(null);
  if (isLoading || !ngo) return <Skeleton className="h-64" />;
  if (ngo.status === NgoStatus.None) return <RegisterNgo rejected={false} />;
  if (ngo.status === NgoStatus.Rejected) return <RegisterNgo rejected />;
  if (ngo.status === NgoStatus.Pending) {
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-saffron-50 text-saffron-600"><Clock className="h-7 w-7" /></div>
        <h2 className="mt-4 text-xl font-bold">Application under review</h2>
        <p className="mt-2 text-ink-500"><b>{ngo.name}</b> was submitted {timeAgo(ngo.registeredAt)}. You can create campaigns as soon as a verifier approves it.</p>
        <Badge tone="saffron" className="mt-5">Pending verification</Badge>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <TrustRing score={trust ?? 0} size={92} showLabel />
        <div className="flex-1">
          <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold">{ngo.name} <Badge tone="leaf" icon={<BadgeCheck className="h-3.5 w-3.5" />}>Verified</Badge></h2>
          <p className="mt-1 text-sm text-ink-500">{ngo.approved} approved · {ngo.rejected} rejected · {eth(ngo.totalReleased)} released to you</p>
        </div>
        <LinkButton href="/campaigns/new" variant="accent"><Plus className="h-4 w-4" /> New campaign</LinkButton>
      </div>
      <div>
        <h3 className="mb-3 text-lg font-bold">Your campaigns</h3>
        {!ids ? <Skeleton className="h-28" /> : ids.length === 0 ? <EmptyState icon={<Building2 className="h-6 w-6" />} title="No campaigns yet" text="Create your first campaign and split it into milestones." action={<LinkButton href="/campaigns/new" variant="accent">Create a campaign</LinkButton>} /> : (
          <div className="space-y-4">{[...ids].reverse().map((id) => <NgoCampaignRow key={String(id)} id={id} onProof={(c, i, m) => setProof({ c, i, m })} />)}</div>
        )}
      </div>
      {proof && <SubmitProofModal c={proof.c} index={proof.i} m={proof.m} open onClose={() => setProof(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ Verifier */
function VerifierTab() {
  const send = useTx();
  const { data: ngos } = useNgos();
  const { data: reviews, isLoading } = usePendingReviews();
  const [busy, setBusy] = useState<string>("");
  const [sel, setSel] = useState<ReviewItem | null>(null);
  const pending = (ngos ?? []).filter((n) => n.status === NgoStatus.Pending);

  const decide = async (addr: string, approve: boolean) => {
    setBusy(addr + approve);
    try { await send({ functionName: "reviewNgo", args: [addr, approve], pending: approve ? "Verifying organisation…" : "Rejecting application…", success: approve ? "Organisation verified" : "Application rejected" }); } catch { /* toast */ } finally { setBusy(""); }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-lg font-bold"><Building2 className="h-5 w-5 text-ink-500" /> NGO applications <Badge tone={pending.length ? "saffron" : "gray"}>{pending.length}</Badge></h3>
        {pending.length === 0 ? <EmptyState icon={<CheckCircle2 className="h-6 w-6" />} title="All caught up" text="No organisations are waiting for verification." /> : (
          <div className="space-y-4">
            {pending.map((n) => (
              <div key={n.wallet} className="card p-5">
                <p className="font-bold">{n.name}</p>
                <p className="mt-0.5 text-xs text-ink-500">Reg. {n.regNo} · {shortAddr(n.wallet)} · applied {timeAgo(n.registeredAt)}</p>
                <p className="mt-3 text-sm text-slate-600">{n.description || "No description."}</p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Button variant="secondary" size="sm" loading={busy === n.wallet + false} onClick={() => decide(n.wallet, false)}><ShieldX className="h-4 w-4" /> Reject</Button>
                  <Button variant="accent" size="sm" loading={busy === n.wallet + true} onClick={() => decide(n.wallet, true)}><ShieldCheck className="h-4 w-4" /> Verify</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-lg font-bold"><ScanSearch className="h-5 w-5 text-ink-500" /> Proofs awaiting review <Badge tone={reviews?.length ? "saffron" : "gray"}>{reviews?.length ?? 0}</Badge></h3>
        {isLoading ? <Skeleton className="h-32" /> : !reviews?.length ? <EmptyState icon={<CheckCircle2 className="h-6 w-6" />} title="Nothing to review" text="New proofs from NGOs will appear here." /> : (
          <div className="space-y-4">
            {reviews.map((r) => {
              const enough = r.campaign.raised - r.campaign.released >= r.milestone.amount;
              return (
                <div key={`${r.campaign.id}-${r.index}`} className="card p-5">
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate font-bold">{r.milestone.title}</p><p className="truncate text-xs text-ink-500">{r.campaign.title}</p></div><span className="shrink-0 font-display font-extrabold">{eth(r.milestone.amount)}</span></div>
                  <p className="mt-2 text-xs text-ink-500">{r.ngo.name} · submitted {timeAgo(r.milestone.submittedAt)}{r.milestone.attempts > 1 ? ` · attempt ${r.milestone.attempts}` : ""}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    {enough ? <Badge tone="leaf">Funds available</Badge> : <Badge tone="saffron" icon={<AlertTriangle className="h-3.5 w-3.5" />}>Funds not raised yet</Badge>}
                    <Button size="sm" onClick={() => setSel(r)}>Review proof</Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      {sel && <ReviewModal c={sel.campaign} index={sel.index} m={sel.milestone} open onClose={() => setSel(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ Page */
export default function Dashboard() {
  const { address, ready, demoName } = useWallet();
  const { data: verifier } = useIsVerifier(address);
  const { data: ngo } = useNgo(address);
  const role = useRole();
  const [tab, setTab] = useState<Tab | null>(null);
  const [connect, setConnect] = useState(false);

  const tabs = useMemo(() => {
    const t: { id: Tab; label: string; icon: typeof Wallet }[] = [{ id: "donations", label: "My donations", icon: HandCoins }, { id: "ngo", label: "NGO workspace", icon: Building2 }];
    if (verifier) t.push({ id: "verifier", label: "Verifier desk", icon: ShieldCheck });
    return t;
  }, [verifier]);

  if (!ready) return <div className="container-page py-10"><Skeleton className="h-64" /></div>;

  if (!address) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-leaf-500 to-ink-600 text-white"><LayoutDashboard className="h-8 w-8" /></div>
          <h1 className="mt-6 text-3xl font-extrabold">Your dashboard</h1>
          <p className="mt-3 text-ink-500">Connect your wallet to see your donations and receipts, manage your NGO&apos;s campaigns, or review proofs as a verifier.</p>
          <Button size="lg" variant="accent" className="mt-8" onClick={() => setConnect(true)}><Wallet className="h-5 w-5" /> Connect wallet</Button>
          {isLocal && <p className="mt-4 inline-flex items-center gap-2 text-sm text-ink-500"><FlaskConical className="h-4 w-4 text-saffron-500" /> No wallet? Pick a demo account for any role.</p>}
        </div>
        <div className="mx-auto mt-14 grid max-w-4xl gap-4 sm:grid-cols-3">
          {[[HandCoins, "Donors", "Track every donation and download QR-verifiable receipts."], [Building2, "NGOs", "Register, create milestone-based campaigns and submit proof."], [ShieldCheck, "Verifiers", "Approve organisations and release funds when proof checks out."]].map(([I, t, d]) => {
            const Icon = I as typeof Wallet;
            return <div key={t as string} className="card p-5"><Icon className="h-6 w-6 text-leaf-600" /><p className="mt-3 font-bold">{t as string}</p><p className="mt-1 text-sm text-ink-500">{d as string}</p></div>;
          })}
        </div>
        <ConnectModal open={connect} onClose={() => setConnect(false)} />
      </div>
    );
  }

  const active: Tab = tab ?? (verifier ? "verifier" : ngo && ngo.status !== NgoStatus.None ? "ngo" : "donations");

  return (
    <div className="container-page py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-3xl font-extrabold">Dashboard</h1><p className="mt-1 text-ink-500">{demoName ?? shortAddr(address)} {role.label && <Badge tone={role.tone} className="ml-2">{role.label}</Badge>}</p></div>
      </div>
      <div className="mb-8 flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-card ring-1 ring-ink-100" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={active === t.id} onClick={() => setTab(t.id)} className={clsx("flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition", active === t.id ? "bg-ink-800 text-white shadow-sm" : "text-ink-600 hover:bg-ink-50")}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      {active === "donations" && <DonationsTab />}
      {active === "ngo" && <NgoTab />}
      {active === "verifier" && verifier && <VerifierTab />}
    </div>
  );
}
