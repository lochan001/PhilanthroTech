import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="no-print mt-24 bg-ink-900 text-ink-100">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-100/70">
            Donations held in escrow and released only when verified proof of use is on record. Built for the RNSIT Interdisciplinary Project (Group 82).
          </p>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold text-white">Explore</p>
          <ul className="space-y-2 text-sm text-ink-100/70">
            <li><Link className="hover:text-white" href="/campaigns">Campaigns</Link></li>
            <li><Link className="hover:text-white" href="/ngos">Verified NGOs</Link></li>
            <li><Link className="hover:text-white" href="/#how-it-works">How it works</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold text-white">For organisations</p>
          <ul className="space-y-2 text-sm text-ink-100/70">
            <li><Link className="hover:text-white" href="/dashboard">Register your NGO</Link></li>
            <li><Link className="hover:text-white" href="/campaigns/new">Start a campaign</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold text-white">Prototype notice</p>
          <p className="text-sm leading-relaxed text-ink-100/70">This is a student prototype running on a test network. No real money is involved and sample organisations are fictional.</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-ink-100/50">© 2026 Team PhilanthroTech · RNS Institute of Technology</div>
    </footer>
  );
}
