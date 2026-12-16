"use client";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Banknote, CheckCircle2, FileCheck2, HandCoins, Lock, QrCode, ScanSearch, ShieldCheck, Sparkles, Store, XCircle } from "lucide-react";
import { CampaignCard, CampaignCardSkeleton, CampaignCover } from "@/components/CampaignCard";
import { LinkButton, ProgressBar, SectionTitle, Skeleton } from "@/components/ui";
import { useCampaigns, useNgos, useStats } from "@/lib/hooks";
import { eth, fmtEth, pct } from "@/lib/format";
import { MilestoneStatus } from "@/lib/types";
import { useMilestones } from "@/lib/hooks";

function Stat({ label, value, loading }: { label: string; value: string; loading?: boolean }) {
  return (
    <div className="rounded-2xl bg-white/5 px-4 py-4 ring-1 ring-inset ring-white/10 backdrop-blur">
      {loading ? <Skeleton className="h-8 w-24 bg-white/10" /> : <p className="whitespace-nowrap font-display text-xl font-extrabold text-white sm:text-2xl">{value}</p>}
      <p className="mt-1 text-xs font-medium text-ink-100/70">{label}</p>
    </div>
  );
}

function HeroPreview() {
  const { data: campaigns } = useCampaigns();
  const c = campaigns?.find((x) => !x.completed && x.released > 0n) ?? campaigns?.[0];
  const { data: ms } = useMilestones(c ? Number(c.id) : undefined);
  if (!c) return <Skeleton className="h-96 w-full max-w-md bg-white/10" />;
  return (
    <div className="relative w-full max-w-md animate-fadeUp">
      <div className="absolute -inset-4 rounded-[2rem] bg-leaf-500/20 blur-2xl" />
      <div className="card relative overflow-hidden">
        <CampaignCover category={c.category} className="h-28" />
        <div className="p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-leaf-600">Live from the blockchain</p>
          <p className="mt-1 text-lg font-bold leading-snug">{c.title}</p>
          <div className="mt-4"><ProgressBar value={pct(c.raised, c.target)} released={pct(c.released, c.target)} /></div>
          <div className="mt-2 flex justify-between text-sm"><span className="font-bold">{eth(c.raised)} raised</span><span className="text-ink-500">{eth(c.released)} released</span></div>
          <ul className="mt-5 space-y-2.5">
            {(ms ?? []).slice(0, 3).map((m, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                {m.status === MilestoneStatus.Approved ? <CheckCircle2 className="h-5 w-5 shrink-0 text-leaf-500" /> : m.status === MilestoneStatus.Submitted ? <ScanSearch className="h-5 w-5 shrink-0 text-saffron-500" /> : <span className="h-5 w-5 shrink-0 rounded-full border-2 border-ink-100" />}
                <span className={m.status === MilestoneStatus.Approved ? "text-ink-900" : "text-ink-500"}>{m.title}</span>
                <span className="ml-auto text-xs font-semibold text-ink-500">{eth(m.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  { icon: BadgeCheck, title: "NGOs are verified first", text: "An organisation must pass a verifier's review before it can create a campaign." },
  { icon: HandCoins, title: "You donate, funds are locked", text: "Your donation goes into a smart-contract escrow, not into the NGO's account." },
  { icon: FileCheck2, title: "NGO submits proof", text: "For each milestone the NGO uploads bills or photos, fingerprinted on the blockchain." },
  { icon: Banknote, title: "Verified, then released", text: "Only after a verifier approves the proof is that instalment released to the NGO." },
];

export default function Home() {
  const { data: stats, isLoading: sl } = useStats();
  const { data: campaigns, isLoading: cl } = useCampaigns();
  const { data: ngos } = useNgos();
  const ngoOf = (a: string) => ngos?.find((n) => n.wallet.toLowerCase() === a.toLowerCase());
  const featured = (campaigns ?? []).filter((c) => !c.completed).slice(0, 3);

  return (
    <>
      {/* HERO */}
      <section className="hero-grid relative overflow-hidden bg-gradient-to-br from-ink-900 via-ink-800 to-ink-700">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-leaf-500/20 blur-3xl" />
        <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div className="animate-fadeUp">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-leaf-400 ring-1 ring-inset ring-white/15"><Sparkles className="h-3.5 w-3.5" /> Donate with proof</span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] text-white sm:text-5xl lg:text-[3.4rem]">See exactly where <span className="bg-gradient-to-r from-leaf-400 to-saffron-400 bg-clip-text text-transparent">every donation</span> goes.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-100/80">UPI and cash prove that money moved. PhilanthroTech proves what it did: funds are held in escrow and released only when an NGO&apos;s proof of use is verified and recorded on the blockchain.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/campaigns" variant="accent" size="lg">Browse campaigns <ArrowRight className="h-5 w-5" /></LinkButton>
              <LinkButton href="/dashboard" variant="light" size="lg">Register your NGO</LinkButton>
            </div>
            <div className="mt-10 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Donated" value={stats ? `${fmtEth(stats.totalRaised, 2)} ETH` : ""} loading={sl} />
              <Stat label="Released after proof" value={stats ? `${fmtEth(stats.totalReleased, 2)} ETH` : ""} loading={sl} />
              <Stat label="Verified NGOs" value={stats ? String(stats.verifiedNgos) : ""} loading={sl} />
              <Stat label="Milestones approved" value={stats ? String(stats.milestonesApproved) : ""} loading={sl} />
            </div>
          </div>
          <div className="flex justify-center lg:justify-end"><HeroPreview /></div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="container-page scroll-mt-20 pt-20">
        <SectionTitle eyebrow="How it works" title="Four steps between your donation and its impact" text="Every step is recorded on-chain, so the history cannot be quietly edited." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card relative p-6">
              <span className="absolute right-5 top-5 font-display text-5xl font-extrabold text-ink-50">{i + 1}</span>
              <div className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-leaf-500 to-ink-600 text-white"><s.icon className="h-6 w-6" /></div>
              <h3 className="relative text-base font-bold">{s.title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-ink-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section className="container-page pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow="Campaigns" title="Active campaigns" text="Fund a cause and follow every milestone." />
          <Link href="/campaigns" className="mb-8 inline-flex items-center gap-1.5 text-sm font-bold text-ink-700 hover:text-leaf-600">View all <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {cl ? [0, 1, 2].map((i) => <CampaignCardSkeleton key={i} />) : featured.map((c, i) => <CampaignCard key={String(c.id)} c={c} ngo={ngoOf(c.ngo)} index={i} />)}
        </div>
      </section>

      {/* COMPARISON */}
      <section className="container-page pt-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <SectionTitle eyebrow="Why PhilanthroTech" title="Payments are solved. Proof of use is not." text="UPI and cash are secure and fast. What they cannot tell you is whether the organisation was genuine and what the money achieved. That is the gap we close." />
            <div className="flex flex-wrap gap-3 text-sm font-semibold text-ink-700">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-leaf-500" /> Verified organisations</span>
              <span className="inline-flex items-center gap-2"><Lock className="h-5 w-5 text-leaf-500" /> Escrow, not trust</span>
              <span className="inline-flex items-center gap-2"><QrCode className="h-5 w-5 text-leaf-500" /> QR-verifiable receipts</span>
            </div>
          </div>
          <div className="card overflow-hidden">
            <div className="grid grid-cols-[1.2fr_1fr_1fr] bg-ink-800 px-5 py-3 text-xs font-bold uppercase tracking-wide text-white"><span /> <span>UPI / Cash</span><span className="text-leaf-400">PhilanthroTech</span></div>
            {[["Payment is secure", true, true], ["NGO is verified by a third party", false, true], ["Funds released only after proof", false, true], ["Proof of use is public", false, true], ["Records cannot be quietly edited", false, true]].map(([t, a, b], i) => (
              <div key={String(t)} className={`grid grid-cols-[1.2fr_1fr_1fr] items-center px-5 py-3.5 text-sm ${i % 2 ? "bg-ink-50/50" : ""}`}>
                <span className="font-medium text-ink-800">{t as string}</span>
                <span>{a ? <CheckCircle2 className="h-5 w-5 text-ink-400" /> : <XCircle className="h-5 w-5 text-red-400" />}</span>
                <span>{b ? <CheckCircle2 className="h-5 w-5 text-leaf-500" /> : <XCircle className="h-5 w-5 text-red-400" />}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST SCORE + CTA */}
      <section className="container-page pt-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink-800 to-ink-600 px-8 py-12 sm:px-14">
          <div className="hero-grid absolute inset-0 opacity-60" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <Store className="mb-4 h-8 w-8 text-saffron-400" />
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">Are you a genuine NGO? Earn trust that donors can see.</h2>
              <p className="mt-3 max-w-xl text-ink-100/80">Verified organisations start with a trust score of 50. Each approved milestone adds 10 points and each rejected proof subtracts 10, so a good track record is public and permanent.</p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <LinkButton href="/dashboard" variant="accent" size="lg">Register your NGO</LinkButton>
              <LinkButton href="/ngos" variant="light" size="lg">See trust scores</LinkButton>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
