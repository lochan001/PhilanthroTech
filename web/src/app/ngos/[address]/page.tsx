"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { isAddress, type Address } from "viem";
import { ArrowLeft, BadgeCheck, Copy } from "lucide-react";
import { CampaignCard, CampaignCardSkeleton } from "@/components/CampaignCard";
import { Badge, EmptyState, Skeleton, TrustRing } from "@/components/ui";
import { useCampaigns, useNgo, useTrust } from "@/lib/hooks";
import { eth, fmtDate, sameAddr, trustLabel } from "@/lib/format";
import { NgoStatus } from "@/lib/types";
import { useToast } from "@/components/Toaster";

export default function NgoProfile() {
  const params = useParams<{ address: string }>();
  const addr = isAddress(params.address) ? (params.address as Address) : undefined;
  const { data: ngo, isLoading } = useNgo(addr);
  const { data: trust } = useTrust(addr);
  const { data: campaigns, isLoading: cl } = useCampaigns();
  const toast = useToast();
  const mine = (campaigns ?? []).filter((c) => sameAddr(c.ngo, addr));

  if (isLoading) return <div className="container-page py-10"><Skeleton className="h-64" /></div>;
  if (!ngo || ngo.status === NgoStatus.None) return <div className="container-page py-16"><EmptyState icon={<BadgeCheck className="h-6 w-6" />} title="Organisation not found" action={<Link href="/ngos" className="font-semibold text-ink-700 underline">Back to NGOs</Link>} /></div>;

  const t = trustLabel(trust ?? 0);
  return (
    <div className="container-page py-10">
      <Link href="/ngos" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="h-4 w-4" /> All NGOs</Link>
      <div className="card flex flex-col gap-8 p-7 sm:flex-row sm:items-center">
        <TrustRing score={trust ?? 0} size={112} showLabel />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold">{ngo.name}</h1>
            {ngo.status === NgoStatus.Verified && <Badge tone="leaf" icon={<BadgeCheck className="h-3.5 w-3.5" />}>Verified</Badge>}
            {ngo.status === NgoStatus.Pending && <Badge tone="saffron">Pending review</Badge>}
          </div>
          <p className="mt-2 max-w-2xl text-ink-500">{ngo.description}</p>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div><dt className="text-ink-500">Registration no.</dt><dd className="font-semibold">{ngo.regNo}</dd></div>
            <div><dt className="text-ink-500">Joined</dt><dd className="font-semibold">{fmtDate(ngo.registeredAt)}</dd></div>
            <div><dt className="text-ink-500">Milestones approved</dt><dd className="font-semibold">{ngo.approved} <span className="font-normal text-ink-500">({ngo.rejected} rejected)</span></dd></div>
            <div><dt className="text-ink-500">Funds released</dt><dd className="font-semibold">{eth(ngo.totalReleased)}</dd></div>
          </dl>
          <button onClick={() => { navigator.clipboard?.writeText(ngo.wallet); toast.success(null, "Wallet address copied"); }} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ink-50 px-3 py-1.5 font-mono text-xs text-ink-600 hover:bg-ink-100"><Copy className="h-3.5 w-3.5" />{ngo.wallet}</button>
          <p className="mt-3 text-xs text-ink-500">Trust rating: <span className="font-semibold">{t.label}</span>. Calculated by the smart contract from on-chain review outcomes.</p>
        </div>
      </div>

      <h2 className="mb-5 mt-10 text-xl font-bold">Campaigns by this organisation</h2>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {cl ? <CampaignCardSkeleton /> : mine.map((c, i) => <CampaignCard key={String(c.id)} c={c} ngo={ngo} index={i} />)}
      </div>
      {!cl && mine.length === 0 && <EmptyState icon={<BadgeCheck className="h-6 w-6" />} title="No campaigns yet" />}
    </div>
  );
}
