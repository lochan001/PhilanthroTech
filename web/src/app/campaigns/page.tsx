"use client";
import { useMemo, useState } from "react";
import { HandCoins, Search } from "lucide-react";
import { CampaignCard, CampaignCardSkeleton } from "@/components/CampaignCard";
import { EmptyState, ErrorBanner, Input, LinkButton, Select } from "@/components/ui";
import { useCampaigns, useNgos } from "@/lib/hooks";
import { CATEGORIES } from "@/lib/categories";
import { pct } from "@/lib/format";
import clsx from "clsx";

const SORTS = [
  { v: "new", l: "Newest first" },
  { v: "funded", l: "Most funded" },
  { v: "closing", l: "Closest to goal" },
];

export default function CampaignsPage() {
  const { data, isLoading, isError, refetch } = useCampaigns();
  const { data: ngos } = useNgos();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [status, setStatus] = useState<"all" | "active" | "completed">("all");
  const [sort, setSort] = useState("new");

  const list = useMemo(() => {
    let l = [...(data ?? [])];
    if (cat !== "All") l = l.filter((c) => (CATEGORIES.includes(c.category) ? c.category : "Other") === cat);
    if (status !== "all") l = l.filter((c) => (status === "completed") === c.completed);
    if (q.trim()) {
      const s = q.toLowerCase();
      l = l.filter((c) => c.title.toLowerCase().includes(s) || c.description.toLowerCase().includes(s) || (ngos?.find((n) => n.wallet === c.ngo)?.name ?? "").toLowerCase().includes(s));
    }
    if (sort === "funded") l.sort((a, b) => pct(b.raised, b.target) - pct(a.raised, a.target));
    if (sort === "closing") l.sort((a, b) => Number(b.raised * 1000n / b.target) - Number(a.raised * 1000n / a.target));
    return l;
  }, [data, ngos, q, cat, status, sort]);

  return (
    <div className="container-page py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Campaigns</h1>
          <p className="mt-2 text-ink-500">Every campaign is run by a verified NGO. Funds are released milestone by milestone.</p>
        </div>
        <LinkButton href="/campaigns/new" variant="secondary">Start a campaign</LinkButton>
      </div>

      <div className="card mb-8 space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search campaigns or organisations" className="pl-10" aria-label="Search campaigns" />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Status">
            <option value="all">All statuses</option><option value="active">Active</option><option value="completed">Completed</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">{SORTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}</Select>
        </div>
        <div className="flex flex-wrap gap-2">
          {["All", ...CATEGORIES].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={clsx("rounded-full px-4 py-1.5 text-sm font-semibold transition", cat === c ? "bg-ink-800 text-white" : "bg-ink-50 text-ink-600 hover:bg-ink-100")}>{c}</button>
          ))}
        </div>
      </div>

      {isError ? <ErrorBanner onRetry={() => refetch()} /> : (
        <>
          <p className="mb-4 text-sm font-medium text-ink-500">{isLoading ? "Loading…" : `${list.length} campaign${list.length === 1 ? "" : "s"}`}</p>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {isLoading ? [0, 1, 2, 3, 4, 5].map((i) => <CampaignCardSkeleton key={i} />) : list.map((c, i) => <CampaignCard key={String(c.id)} c={c} index={i} ngo={ngos?.find((n) => n.wallet.toLowerCase() === c.ngo.toLowerCase())} />)}
          </div>
          {!isLoading && list.length === 0 && <EmptyState icon={<HandCoins className="h-6 w-6" />} title="No campaigns match your filters" text="Try a different search or category." />}
        </>
      )}
    </div>
  );
}
