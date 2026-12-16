"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, BadgeCheck, CheckCircle2, Copy, Lock, QrCode, Receipt, Share2, Users } from "lucide-react";
import { CampaignCover } from "@/components/CampaignCard";
import { DonatePanel } from "@/components/DonatePanel";
import { MilestoneItem } from "@/components/Milestones";
import { Badge, EmptyState, ErrorBanner, ProgressBar, Skeleton, TrustRing } from "@/components/ui";
import { useToast } from "@/components/Toaster";
import { useCampaign, useCampaignDonations, useIsVerifier, useMilestones, useNgo, useTrust } from "@/lib/hooks";
import { useWallet } from "@/lib/wallet";
import { categoryStyle } from "@/lib/categories";
import { eth, fmtDate, pct, sameAddr, shortAddr, timeAgo } from "@/lib/format";

export default function CampaignPage() {
  const params = useParams<{ id: string }>();
  const id = /^\d+$/.test(params.id) ? Number(params.id) : undefined;
  const { data: c, isLoading, isError, refetch } = useCampaign(id);
  const { data: ms } = useMilestones(id);
  const { data: donations } = useCampaignDonations(id);
  const { data: ngo } = useNgo(c?.ngo);
  const { data: trust } = useTrust(c?.ngo);
  const { address } = useWallet();
  const { data: verifier } = useIsVerifier(address);
  const toast = useToast();
  const [qr, setQr] = useState(false);

  if (isError) return <div className="container-page py-16"><ErrorBanner onRetry={() => refetch()} /></div>;
  if (id === undefined || (!isLoading && !c)) return <div className="container-page py-16"><EmptyState icon={<Receipt className="h-6 w-6" />} title="Campaign not found" action={<Link href="/campaigns" className="font-semibold underline">Browse campaigns</Link>} /></div>;
  if (isLoading || !c) return <div className="container-page py-10"><Skeleton className="h-48" /><div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]"><Skeleton className="h-96" /><Skeleton className="h-96" /></div></div>;

  const s = categoryStyle(c.category);
  const funded = pct(c.raised, c.target);
  const released = pct(c.released, c.target);
  const escrow = c.raised - c.released;
  const isOwner = sameAddr(address, c.ngo);
  const url = typeof window !== "undefined" ? window.location.href : "";

  return (
    <div className="container-page py-8">
      <Link href="/campaigns" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> All campaigns</Link>

      <div className="relative overflow-hidden rounded-3xl">
        <CampaignCover category={c.category} className="h-52 sm:h-60" big />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-ink-950/10 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${s.chip}`}>{c.category}</span>
            {c.completed ? <Badge tone="leaf" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Completed</Badge> : <Badge tone="saffron">Active</Badge>}
          </div>
          <h1 className="mt-3 max-w-3xl text-2xl font-extrabold leading-tight text-white sm:text-4xl">{c.title}</h1>
        </div>
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="text-xl font-bold">About this campaign</h2>
            <p className="mt-3 leading-relaxed text-slate-600">{c.description || "No description provided."}</p>
            <p className="mt-3 text-xs text-ink-500">Started {fmtDate(c.createdAt)}</p>
          </section>

          <section aria-labelledby="ms">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
              <div><h2 id="ms" className="text-xl font-bold">Milestones and proof of use</h2><p className="mt-1 text-sm text-ink-500">Each instalment is released only after its proof is verified.</p></div>
              {ms && <Badge tone="ink">{ms.filter((m) => m.status === 2).length} of {ms.length} approved</Badge>}
            </div>
            <ol>
              {!ms ? [0, 1, 2].map((i) => <Skeleton key={i} className="mb-6 h-28" />) : ms.map((_, i) => <MilestoneItem key={i} ms={ms} i={i} c={c} isOwner={isOwner} isVerifier={!!verifier} />)}
            </ol>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold">Recent donations</h2>
            {!donations ? <Skeleton className="h-32" /> : donations.length === 0 ? <EmptyState icon={<Users className="h-6 w-6" />} title="Be the first to donate" text="Your donation will appear here with a verifiable receipt." /> : (
              <div className="card divide-y divide-ink-100 overflow-hidden">
                {donations.slice(0, 8).map((d) => (
                  <Link key={String(d.id)} href={`/receipt/${d.id}`} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm transition hover:bg-ink-50">
                    <span className="flex min-w-0 items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-leaf-500 to-ink-600 text-xs font-bold text-white">{d.donor.slice(2, 4).toUpperCase()}</span><span className="min-w-0"><span className="block font-mono font-semibold">{shortAddr(d.donor)}</span><span className="text-xs text-ink-500">{timeAgo(d.timestamp)}</span></span></span>
                    <span className="flex items-center gap-3"><span className="font-bold">{eth(d.amount)}</span><Receipt className="h-4 w-4 text-ink-400" /></span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {ngo && (
            <section>
              <h2 className="mb-4 text-xl font-bold">About the organisation</h2>
              <Link href={`/ngos/${ngo.wallet}`} className="card flex items-center gap-5 p-5 transition hover:shadow-lift">
                <TrustRing score={trust ?? 0} size={68} showLabel />
                <div className="min-w-0"><p className="flex items-center gap-1.5 font-bold">{ngo.name} <BadgeCheck className="h-4 w-4 text-leaf-500" /></p><p className="mt-1 line-clamp-2 text-sm text-ink-500">{ngo.description}</p><p className="mt-1 text-xs text-ink-500">Reg. {ngo.regNo} · {ngo.approved} milestones approved</p></div>
              </Link>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24">
          <div className="card p-6">
            <p className="font-display text-3xl font-extrabold">{eth(c.raised)}</p>
            <p className="text-sm text-ink-500">raised of {eth(c.target)} goal</p>
            <ProgressBar value={funded} released={released} className="mt-4" />
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-ink-50 py-2.5"><p className="text-base font-bold">{funded}%</p><p className="text-[11px] text-ink-500">funded</p></div>
              <div className="rounded-xl bg-leaf-50 py-2.5"><p className="text-base font-bold text-leaf-700">{eth(c.released, 2)}</p><p className="text-[11px] text-leaf-700/70">released</p></div>
              <div className="rounded-xl bg-ink-50 py-2.5"><p className="text-base font-bold">{c.donationCount}</p><p className="text-[11px] text-ink-500">donations</p></div>
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs text-ink-500"><Lock className="h-3.5 w-3.5" /> {eth(escrow)} currently held in escrow</p>
            <hr className="my-5 border-ink-100" />
            <DonatePanel c={c} />
          </div>

          <div className="card mt-4 p-5">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 text-sm font-bold"><Share2 className="h-4 w-4" /> Share this campaign</p>
              <button onClick={() => setQr((v) => !v)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-600 hover:text-ink-900"><QrCode className="h-4 w-4" /> {qr ? "Hide QR" : "Show QR"}</button>
            </div>
            <button onClick={() => { navigator.clipboard?.writeText(url); toast.success(null, "Campaign link copied"); }} className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl bg-ink-50 px-3.5 py-2.5 text-left text-xs text-ink-600 hover:bg-ink-100"><span className="truncate">{url}</span><Copy className="h-4 w-4 shrink-0" /></button>
            {qr && <div className="mt-4 flex justify-center rounded-xl bg-white p-3"><QRCodeSVG value={url} size={150} fgColor="#0F2747" /></div>}
          </div>
        </aside>
      </div>
    </div>
  );
}
