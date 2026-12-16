"use client";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, FileCheck2, FileUp, Hash, Lock, ScanSearch, ShieldCheck, ShieldX, Upload } from "lucide-react";
import clsx from "clsx";
import { Badge, Button, Field, Modal, Textarea } from "./ui";
import { useToast } from "./Toaster";
import { useTx } from "@/lib/tx";
import { eth, fmtDate, proofHref, shortHash, timeAgo } from "@/lib/format";
import { milestoneUiState } from "@/lib/data";
import type { Campaign, Milestone } from "@/lib/types";

const IMG = /\.(svg|png|jpe?g|webp)$/i;

/** Re-hashes the proof file in the browser and compares it with the hash stored on-chain. */
async function verifyHash(m: Milestone): Promise<boolean> {
  const res = await fetch(proofHref(m.proofURI));
  if (!res.ok) throw new Error("Could not download the proof file.");
  const digest = await crypto.subtle.digest("SHA-256", await res.arrayBuffer());
  const hex = "0x" + Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.toLowerCase() === m.proofHash.toLowerCase();
}

export function ProofModal({ m, open, onClose }: { m: Milestone; open: boolean; onClose: () => void }) {
  const [state, setState] = useState<"idle" | "busy" | "ok" | "bad">("idle");
  const href = proofHref(m.proofURI);
  return (
    <Modal open={open} onClose={() => { setState("idle"); onClose(); }} title={`Proof: ${m.title}`} wide>
      <div className="overflow-hidden rounded-xl border border-ink-100 bg-ink-50">
        {IMG.test(m.proofURI) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={href} alt={`Proof for ${m.title}`} className="mx-auto max-h-[22rem] w-auto" />
        ) : (
          <div className="flex h-40 flex-col items-center justify-center gap-2 text-ink-500"><FileCheck2 className="h-8 w-8" /><a href={href} target="_blank" rel="noreferrer" className="font-semibold text-ink-700 underline">Open document</a></div>
        )}
      </div>
      {m.note && <p className="mt-4 text-sm text-ink-700"><span className="font-semibold">NGO note:</span> {m.note}</p>}
      <div className="mt-4 rounded-xl bg-ink-50 p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink-500"><Hash className="h-3.5 w-3.5" /> Fingerprint recorded on-chain (SHA-256)</p>
        <p className="mt-1 break-all font-mono text-xs text-ink-700">{m.proofHash}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button size="sm" variant="secondary" loading={state === "busy"} onClick={async () => { setState("busy"); try { setState((await verifyHash(m)) ? "ok" : "bad"); } catch { setState("bad"); } }}>
            <ShieldCheck className="h-4 w-4" /> Verify file integrity
          </Button>
          {state === "ok" && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-leaf-600"><CheckCircle2 className="h-4 w-4" /> File matches the on-chain fingerprint</span>}
          {state === "bad" && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600"><ShieldX className="h-4 w-4" /> Does not match, or file unavailable</span>}
          <a href={href} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-ink-600 hover:text-ink-900">Open original <ExternalLink className="h-3.5 w-3.5" /></a>
        </div>
      </div>
    </Modal>
  );
}

export function SubmitProofModal({ c, index, m, open, onClose }: { c: Campaign; index: number; m: Milestone; open: boolean; onClose: () => void }) {
  const send = useTx();
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error ?? "Upload failed");
      await send({ functionName: "submitProof", args: [c.id, BigInt(index), out.uri, out.hash, note], pending: "Recording proof on the blockchain…", success: "Proof submitted for review" });
      setFile(null); setNote(""); onClose();
    } catch (e) {
      if (!(e as { shortMessage?: string }).shortMessage && (e as Error).message) toast.error(null, (e as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Submit proof: ${m.title}`}>
      {m.status === 3 && m.reviewNote && <div className="mb-4 flex gap-2.5 rounded-xl bg-saffron-50 p-3.5 text-sm text-saffron-600"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span><b>Verifier asked for changes:</b> {m.reviewNote}</span></div>}
      <div className="space-y-4">
        <Field label="Proof file" hint="Bill, invoice, receipt or geo-tagged photo. PNG, JPG, WEBP, SVG or PDF, up to 5 MB.">
          <label className={clsx("flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition hover:border-leaf-500 hover:bg-leaf-50/40", file ? "border-leaf-500 bg-leaf-50/40" : "border-ink-100")}>
            <FileUp className="h-7 w-7 text-ink-500" />
            <span className="text-sm font-semibold text-ink-800">{file ? file.name : "Click to choose a file"}</span>
            <input type="file" accept=".png,.jpg,.jpeg,.webp,.svg,.pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        </Field>
        <Field label="Note for the verifier" hint="Optional. Explain what the proof shows.">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} placeholder="e.g. 600 textbook sets delivered to 12 schools" />
        </Field>
        <p className="rounded-xl bg-ink-50 p-3 text-xs text-ink-600">The file&apos;s SHA-256 fingerprint is written to the blockchain. If the file is changed later, the fingerprint will no longer match.</p>
        <Button className="w-full" size="lg" loading={busy} disabled={!file} onClick={submit}><Upload className="h-4 w-4" /> Submit for review</Button>
      </div>
    </Modal>
  );
}

export function ReviewModal({ c, index, m, open, onClose }: { c: Campaign; index: number; m: Milestone; open: boolean; onClose: () => void }) {
  const send = useTx();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"" | "yes" | "no">("");
  const enough = c.raised - c.released >= m.amount;
  const decide = async (approve: boolean) => {
    if (!approve && note.trim().length < 3) return;
    setBusy(approve ? "yes" : "no");
    try {
      await send({ functionName: "reviewMilestone", args: [c.id, BigInt(index), approve, note], pending: approve ? "Approving and releasing funds…" : "Sending feedback to the NGO…", success: approve ? `Approved. ${eth(m.amount)} released to the NGO` : "Changes requested" });
      setNote(""); onClose();
    } catch { /* toast shown */ } finally { setBusy(""); }
  };
  return (
    <Modal open={open} onClose={onClose} title={`Review: ${m.title}`} wide>
      <ProofPreview m={m} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-ink-50 p-3.5 text-sm"><p className="text-ink-500">Instalment to release</p><p className="text-lg font-bold">{eth(m.amount)}</p></div>
        <div className={clsx("rounded-xl p-3.5 text-sm", enough ? "bg-leaf-50" : "bg-saffron-50")}><p className="text-ink-500">Held in escrow</p><p className="text-lg font-bold">{eth(c.raised - c.released)}</p>{!enough && <p className="mt-1 text-xs font-semibold text-saffron-600">Not enough funds raised yet to approve.</p>}</div>
      </div>
      {m.note && <p className="mt-4 text-sm"><span className="font-semibold">NGO note:</span> {m.note}</p>}
      <div className="mt-4"><Field label="Your note" hint="Required when requesting changes."><Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} placeholder="e.g. Bill verified against the beneficiary list" /></Field></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Button variant="secondary" loading={busy === "no"} disabled={note.trim().length < 3} onClick={() => decide(false)}><ShieldX className="h-4 w-4" /> Request changes</Button>
        <Button variant="accent" loading={busy === "yes"} disabled={!enough} onClick={() => decide(true)}><ShieldCheck className="h-4 w-4" /> Approve and release</Button>
      </div>
    </Modal>
  );
}

export function ProofPreview({ m }: { m: Milestone }) {
  const href = proofHref(m.proofURI);
  return (
    <div className="overflow-hidden rounded-xl border border-ink-100 bg-ink-50">
      {IMG.test(m.proofURI) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={href} alt={`Proof for ${m.title}`} className="mx-auto max-h-64 w-auto" />
      ) : <a href={href} target="_blank" rel="noreferrer" className="flex h-24 items-center justify-center gap-2 font-semibold text-ink-700 underline"><FileCheck2 className="h-5 w-5" /> Open document</a>}
      <p className="break-all border-t border-ink-100 bg-white px-3 py-2 font-mono text-[11px] text-ink-500">SHA-256 {m.proofHash}</p>
    </div>
  );
}

interface ItemProps { ms: Milestone[]; i: number; c: Campaign; isOwner: boolean; isVerifier: boolean }

export function MilestoneItem({ ms, i, c, isOwner, isVerifier }: ItemProps) {
  const m = ms[i];
  const state = milestoneUiState(ms, i);
  const [proof, setProof] = useState(false);
  const [submit, setSubmit] = useState(false);
  const [review, setReview] = useState(false);
  const last = i === ms.length - 1;

  const dot = {
    approved: <span className="flex h-9 w-9 items-center justify-center rounded-full bg-leaf-500 text-white"><CheckCircle2 className="h-5 w-5" /></span>,
    review: <span className="flex h-9 w-9 items-center justify-center rounded-full bg-saffron-500 text-white"><ScanSearch className="h-5 w-5" /></span>,
    changes: <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500 text-white"><AlertTriangle className="h-5 w-5" /></span>,
    open: <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink-600 bg-white font-bold text-ink-700">{i + 1}</span>,
    locked: <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-100 text-ink-400"><Lock className="h-4 w-4" /></span>,
  }[state];

  const badge = {
    approved: <Badge tone="leaf">Approved · {eth(m.amount)} released</Badge>,
    review: <Badge tone="saffron">In review</Badge>,
    changes: <Badge tone="red">Changes requested</Badge>,
    open: <Badge tone="ink">Awaiting proof</Badge>,
    locked: <Badge tone="gray">Locked</Badge>,
  }[state];

  return (
    <li className="relative flex gap-4 pb-8 last:pb-0">
      {!last && <span className="absolute left-[17px] top-10 h-[calc(100%-2.5rem)] w-0.5 bg-ink-100" aria-hidden />}
      <div className="relative z-10 shrink-0">{dot}</div>
      <div className="min-w-0 flex-1 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-500">Milestone {i + 1}</p>
            <h4 className="mt-0.5 text-base font-bold">{m.title}</h4>
          </div>
          <div className="flex items-center gap-2.5"><span className="font-display text-lg font-extrabold">{eth(m.amount)}</span>{badge}</div>
        </div>

        {m.proofURI && state !== "open" && state !== "locked" && (
          <div className="mt-4 rounded-xl bg-ink-50 p-3.5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 font-semibold text-ink-800"><FileCheck2 className="h-4 w-4 text-ink-500" /> Proof submitted {timeAgo(m.submittedAt)}{m.attempts > 1 ? ` (attempt ${m.attempts})` : ""}</p>
              <Button size="sm" variant="secondary" onClick={() => setProof(true)}>View proof</Button>
            </div>
            <p className="mt-1.5 font-mono text-xs text-ink-500">{shortHash(m.proofHash)}</p>
            {m.note && <p className="mt-2 text-ink-700">“{m.note}”</p>}
          </div>
        )}
        {m.reviewNote && (state === "approved" || state === "changes") && (
          <p className={clsx("mt-3 flex items-start gap-2 rounded-xl p-3 text-sm", state === "approved" ? "bg-leaf-50 text-leaf-700" : "bg-red-50 text-red-700")}>
            {state === "approved" ? <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> : <ShieldX className="mt-0.5 h-4 w-4 shrink-0" />}
            <span><b>Verifier{m.reviewedAt ? ` · ${fmtDate(m.reviewedAt)}` : ""}:</b> {m.reviewNote}</span>
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2.5">
          {isOwner && (state === "open" || state === "changes") && <Button size="sm" variant="accent" onClick={() => setSubmit(true)}><Upload className="h-4 w-4" /> {state === "changes" ? "Resubmit proof" : "Submit proof"}</Button>}
          {isVerifier && state === "review" && <Button size="sm" variant="primary" onClick={() => setReview(true)}><ShieldCheck className="h-4 w-4" /> Review proof</Button>}
          {state === "locked" && <p className="text-xs text-ink-500">Unlocks after milestone {i} is approved.</p>}
        </div>
      </div>
      {m.proofURI && <ProofModal m={m} open={proof} onClose={() => setProof(false)} />}
      {submit && <SubmitProofModal c={c} index={i} m={m} open={submit} onClose={() => setSubmit(false)} />}
      {review && <ReviewModal c={c} index={i} m={m} open={review} onClose={() => setReview(false)} />}
    </li>
  );
}
