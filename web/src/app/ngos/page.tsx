"use client";
import Link from "next/link";
import { BadgeCheck, Building2, Clock } from "lucide-react";
import { Badge, EmptyState, ErrorBanner, Skeleton, TrustRing } from "@/components/ui";
import { useNgos } from "@/lib/hooks";
import { eth, fmtDate, shortAddr } from "@/lib/format";
import { NgoStatus } from "@/lib/types";

export default function NgosPage() {
  const { data, isLoading, isError, refetch } = useNgos();
  const verified = (data ?? []).filter((n) => n.status === NgoStatus.Verified).sort((a, b) => b.trust - a.trust);
  const pending = (data ?? []).filter((n) => n.status === NgoStatus.Pending);

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-extrabold">Verified NGOs</h1>
      <p className="mt-2 max-w-2xl text-ink-500">Only organisations reviewed by a platform verifier can run campaigns. Trust score = 50 for a verified NGO, +10 for every approved milestone, −10 for every rejected proof.</p>

      {isError ? <div className="mt-8"><ErrorBanner onRetry={() => refetch()} /></div> : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {isLoading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-52" />)}
          {verified.map((n) => (
            <Link key={n.wallet} href={`/ngos/${n.wallet}`} className="card group flex gap-5 p-6 transition hover:-translate-y-1 hover:shadow-lift">
              <TrustRing score={n.trust} size={72} showLabel />
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-1.5 text-base font-bold"><span className="truncate">{n.name}</span><BadgeCheck className="h-4 w-4 shrink-0 text-leaf-500" /></h3>
                <p className="mt-1 line-clamp-2 text-sm text-ink-500">{n.description}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone="ink">{n.campaigns} campaign{n.campaigns === 1 ? "" : "s"}</Badge>
                  <Badge tone="leaf">{n.approved} approved</Badge>
                  {n.rejected > 0 && <Badge tone="saffron">{n.rejected} rejected</Badge>}
                </div>
                <p className="mt-3 text-xs text-ink-500">{eth(n.totalReleased)} released · reg. {n.regNo}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
      {!isLoading && !isError && verified.length === 0 && <div className="mt-8"><EmptyState icon={<Building2 className="h-6 w-6" />} title="No verified NGOs yet" text="Registered organisations appear here once a verifier approves them." /></div>}

      {pending.length > 0 && (
        <div className="mt-12">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Clock className="h-5 w-5 text-saffron-500" /> Awaiting verification</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {pending.map((n) => (
              <div key={n.wallet} className="card flex items-center justify-between gap-4 p-4">
                <div className="min-w-0"><p className="truncate font-semibold">{n.name}</p><p className="text-xs text-ink-500">{shortAddr(n.wallet)} · applied {fmtDate(n.registeredAt)}</p></div>
                <Badge tone="saffron">Pending review</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
