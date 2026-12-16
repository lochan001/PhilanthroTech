"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, BadgeCheck, Printer, ShieldCheck } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { Button, EmptyState, Skeleton } from "@/components/ui";
import { useCampaign, useDonation, useDonationTx, useNgo } from "@/lib/hooks";
import { chainLabel, contractAddress, explorerTx } from "@/lib/chain";
import { eth, fmtDate } from "@/lib/format";

function Row({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-ink-100 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <dt className="text-sm text-ink-500">{k}</dt>
      <dd className={`break-all text-sm font-semibold text-ink-900 sm:text-right ${mono ? "font-mono text-xs" : ""}`}>{v}</dd>
    </div>
  );
}

export default function Receipt() {
  const params = useParams<{ id: string }>();
  const id = /^\d+$/.test(params.id) ? Number(params.id) : undefined;
  const { data: d, isLoading, isError } = useDonation(id);
  const { data: c } = useCampaign(d ? Number(d.campaignId) : undefined);
  const { data: ngo } = useNgo(c?.ngo);
  const { data: tx } = useDonationTx(id);
  const url = typeof window !== "undefined" ? window.location.href : "";

  if (isLoading) return <div className="container-page max-w-2xl py-10"><Skeleton className="h-[34rem]" /></div>;
  if (isError || !d) return <div className="container-page py-16"><EmptyState icon={<ShieldCheck className="h-6 w-6" />} title="Receipt not found" text="No donation with this number exists on the blockchain." action={<Link href="/campaigns" className="font-semibold underline">Browse campaigns</Link>} /></div>;

  return (
    <div className="container-page max-w-2xl py-10">
      <Link href={`/campaign/${d.campaignId}`} className="no-print mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> Back to campaign</Link>
      <article className="card overflow-hidden">
        <div className="bg-gradient-to-br from-ink-800 to-ink-600 px-7 py-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3"><LogoMark className="h-10 w-10" /><div><p className="font-display text-lg font-extrabold">Donation receipt</p><p className="text-xs text-ink-100/70">PhilanthroTech · {chainLabel}</p></div></div>
            <p className="font-mono text-sm text-ink-100/80">#{String(d.id).padStart(5, "0")}</p>
          </div>
          <p className="mt-6 text-sm text-ink-100/70">Amount donated</p>
          <p className="font-display text-4xl font-extrabold">{eth(d.amount, 6)}</p>
        </div>

        <div className="px-7 py-5">
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-leaf-50 px-4 py-3 text-sm font-semibold text-leaf-700"><ShieldCheck className="h-5 w-5" /> Verified on-chain. Read directly from the smart contract just now.</div>
          <dl>
            <Row k="Campaign" v={c ? <Link href={`/campaign/${c.id}`} className="underline decoration-ink-200 underline-offset-2 hover:decoration-ink-600">{c.title}</Link> : "…"} />
            <Row k="Organisation" v={ngo ? <span className="inline-flex items-center gap-1.5">{ngo.name} <BadgeCheck className="h-4 w-4 text-leaf-500" /></span> : "…"} />
            <Row k="Date" v={fmtDate(d.timestamp, true)} />
            <Row k="Donor wallet" v={d.donor} mono />
            <Row k="Transaction" v={tx ? (explorerTx(tx) ? <a href={explorerTx(tx)} target="_blank" rel="noreferrer" className="underline">{tx}</a> : tx) : "…"} mono />
            <Row k="Contract" v={contractAddress} mono />
          </dl>

          <div className="mt-6 flex items-center gap-5 rounded-2xl bg-ink-50 p-5">
            <div className="shrink-0 rounded-xl bg-white p-2.5"><QRCodeSVG value={url || "receipt"} size={96} fgColor="#0F2747" /></div>
            <div><p className="font-bold">Scan to verify</p><p className="mt-1 text-sm text-ink-500">This QR code opens this receipt, which is always re-read from the blockchain. Anyone can check it, no login needed.</p></div>
          </div>
          <div className="no-print mt-5 flex justify-end"><Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print receipt</Button></div>
        </div>
      </article>
    </div>
  );
}
