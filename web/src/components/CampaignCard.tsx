"use client";
import Link from "next/link";
import { BadgeCheck, CheckCircle2, Users } from "lucide-react";
import clsx from "clsx";
import { Badge, ProgressBar, Skeleton } from "./ui";
import { categoryStyle } from "@/lib/categories";
import { eth, pct } from "@/lib/format";
import type { Campaign, Ngo } from "@/lib/types";

export function CampaignCover({ category, className, big }: { category: string; className?: string; big?: boolean }) {
  const s = categoryStyle(category);
  const Icon = s.icon;
  return (
    <div className={clsx("relative overflow-hidden", className)} style={{ backgroundImage: `linear-gradient(135deg, ${s.from}, ${s.to})` }} aria-hidden>
      <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/10" />
      <div className="absolute -bottom-12 left-6 h-36 w-36 rounded-full bg-white/10" />
      <div className="absolute left-1/3 top-4 h-16 w-16 rounded-full bg-white/10" />
      <Icon className={clsx("absolute text-white/90", big ? "bottom-6 right-8 h-28 w-28" : "bottom-4 right-5 h-16 w-16")} strokeWidth={1.4} />
    </div>
  );
}

export function CampaignCard({ c, ngo, index = 0 }: { c: Campaign; ngo?: Ngo; index?: number }) {
  const s = categoryStyle(c.category);
  const funded = pct(c.raised, c.target);
  const released = pct(c.released, c.target);
  return (
    <Link href={`/campaign/${c.id}`} className="card group flex animate-fadeUp flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lift" style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}>
      <div className="relative">
        <CampaignCover category={c.category} className="h-36" />
        <span className={clsx("absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold", s.chip)}>{c.category}</span>
        {c.completed && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-leaf-700"><CheckCircle2 className="h-3.5 w-3.5" /> Completed</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-base font-bold leading-snug group-hover:text-ink-600">{c.title}</h3>
        <div className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-500">
          {ngo ? <><BadgeCheck className="h-4 w-4 shrink-0 text-leaf-500" /><span className="truncate">{ngo.name}</span></> : <Skeleton className="h-4 w-32" />}
        </div>
        <div className="mt-5">
          <ProgressBar value={funded} released={released} />
          <div className="mt-2.5 flex items-baseline justify-between text-sm">
            <span><span className="font-bold text-ink-900">{eth(c.raised)}</span> <span className="text-ink-500">of {eth(c.target)}</span></span>
            <span className="font-semibold text-ink-700">{funded}%</span>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-ink-100 pt-3.5 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {c.donationCount} donation{c.donationCount === 1 ? "" : "s"}</span>
          <Badge tone="leaf">{eth(c.released)} released</Badge>
        </div>
      </div>
    </Link>
  );
}

export function CampaignCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <Skeleton className="h-36 rounded-none" />
      <div className="space-y-3 p-5"><Skeleton className="h-5 w-4/5" /><Skeleton className="h-4 w-1/2" /><Skeleton className="mt-6 h-2.5 w-full" /><Skeleton className="h-4 w-2/3" /></div>
    </div>
  );
}
