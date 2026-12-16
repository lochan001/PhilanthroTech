# PhilanthroTech: Smart Donation Tracking System Using Blockchain

Phase-II prototype (RNSIT Interdisciplinary Project, Group 82). Donations are held in a smart-contract escrow and
released **milestone by milestone, only after a verifier approves the NGO's proof of use**.

## What works
- **NGO registry**: NGOs apply, a verifier approves or rejects. Only verified NGOs can create campaigns.
- **Milestone campaigns**: target = sum of milestones; donations are locked in escrow.
- **Proof of use**: NGO uploads a bill or photo; its SHA-256 fingerprint is stored on-chain. Anyone can re-hash the file to verify it.
- **Verifier review**: approve (instalment is paid to the NGO) or request changes with a note.
- **Trust score** (computed by the contract): verified = 50, +10 per approved milestone, -10 per rejected proof.
- **QR-verifiable receipts**: every donation has a receipt page re-read from the chain, with a QR code.
- Role-aware dashboards (donor, NGO, verifier), search and filters, responsive UI.
- 14 automated contract tests.

## Quick start (local demo, no wallet needed)
Requires Node.js 18+.

```bash
npm install
npm run setup:web
npm run node:demo          # terminal 1: local blockchain (starts 14 days in the past so demo data has realistic dates)
npm run deploy:local       # terminal 2: deploy the contract
npm run seed:local         #             add demo NGOs, campaigns, donations and proofs
cd web && npm run dev      # terminal 3: open http://localhost:3000
```
Click **Connect wallet** and choose a **demo account** (verifier, NGOs, donors). Restart the node to reset all data.

Run the tests with `npm test`.

## Use MetaMask / Sepolia
1. Copy `.env.example` to `.env`, fill in an RPC URL and a **test-only** wallet key, get free Sepolia ETH from a faucet.
2. `npm run deploy:sepolia`
3. Copy `web/.env.example` to `web/.env.local` and set `NEXT_PUBLIC_CHAIN_ID=11155111` and the RPC URL.
4. `cd web && npm run build && npm start`. Connect MetaMask; the app asks it to switch networks.
The account that deploys the contract becomes the verifier/admin.

## Structure
```
contracts/PhilanthroTech.sol   smart contract (OpenZeppelin AccessControl + ReentrancyGuard)
test/                          Hardhat tests
scripts/deploy.js, seed.js     deployment and demo data
web/                           Next.js 14 + TypeScript + Tailwind + viem app
docs/screenshots/              screenshots used in the Phase-II presentation
```

## Known limitations (honest list)
- Prototype, **not audited**. Test networks only, no real money.
- Demo accounts use public Hardhat keys and only work on the local network.
- The upload endpoint has no authentication (type and size are limited). Add auth before any real deployment.
- IPFS pinning through Pinata is implemented but not tested here (needs your `PINATA_JWT`). Without it, files are stored on the web server.
- A proof proves a file existed and was not changed; it cannot prove the file is truthful. That is why a human verifier reviews each one.
- Not built yet: UPI/card payments, refunds when a target is missed, fake-bill detection, off-chain database.
