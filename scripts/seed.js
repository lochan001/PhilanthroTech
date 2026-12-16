// Seeds a LOCAL chain with demo data (NGOs, campaigns, donations, proofs) so the UI has something to show.
// Run after `npm run node` + `npm run deploy:local`. For realistic dates start the node with DEMO_BACKDATE=14.
const hre = require("hardhat");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const E = (v) => hre.ethers.parseEther(String(v));
const DAY = 86400;
const proofDir = path.join(__dirname, "..", "web", ".data", "proofs");

async function advance(days) {
  await hre.network.provider.send("evm_increaseTime", [Math.round(days * DAY)]);
  await hre.network.provider.send("evm_mine");
}

// ---- demo evidence files (SVG), stored by content hash exactly like real uploads ----
function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
function invoiceSvg({ vendor, no, date, lines, note }) {
  const total = lines.reduce((a, l) => a + l[1] * l[2], 0);
  const rows = lines.map((l, i) =>
    `<text x="40" y="${200 + i * 34}" font-size="17" fill="#1f2937">${esc(l[0])}</text>` +
    `<text x="420" y="${200 + i * 34}" font-size="17" fill="#1f2937" text-anchor="end">${l[1]} x ${l[2]}</text>` +
    `<text x="560" y="${200 + i * 34}" font-size="17" fill="#1f2937" text-anchor="end">${(l[1] * l[2]).toLocaleString("en-IN")}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="${300 + lines.length * 34}" viewBox="0 0 600 ${300 + lines.length * 34}" font-family="Helvetica,Arial,sans-serif">
<rect width="600" height="${300 + lines.length * 34}" fill="#ffffff"/><rect width="600" height="70" fill="#0f2747"/>
<text x="40" y="44" font-size="24" font-weight="700" fill="#ffffff">TAX INVOICE</text>
<text x="560" y="44" font-size="15" fill="#9fd8bd" text-anchor="end">No. ${esc(no)}</text>
<text x="40" y="110" font-size="20" font-weight="700" fill="#0f2747">${esc(vendor)}</text>
<text x="40" y="136" font-size="14" fill="#6b7280">Date: ${esc(date)}  |  Demo evidence (sample data)</text>
<line x1="40" y1="158" x2="560" y2="158" stroke="#d1d5db"/>
<text x="40" y="182" font-size="13" fill="#6b7280" font-weight="700">ITEM</text><text x="420" y="182" font-size="13" fill="#6b7280" text-anchor="end" font-weight="700">QTY x RATE</text><text x="560" y="182" font-size="13" fill="#6b7280" text-anchor="end" font-weight="700">AMOUNT (INR)</text>
${rows}
<line x1="40" y1="${208 + lines.length * 34}" x2="560" y2="${208 + lines.length * 34}" stroke="#d1d5db"/>
<text x="420" y="${240 + lines.length * 34}" font-size="18" font-weight="700" fill="#0f2747" text-anchor="end">TOTAL</text>
<text x="560" y="${240 + lines.length * 34}" font-size="18" font-weight="700" fill="#0f2747" text-anchor="end">INR ${total.toLocaleString("en-IN")}</text>
<text x="40" y="${280 + lines.length * 34}" font-size="13" fill="#6b7280">${esc(note)}</text></svg>`;
}
function photoSvg({ title, caption, c1, c2, glyph }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420" font-family="Helvetica,Arial,sans-serif">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="640" height="420" fill="url(#g)"/>
<circle cx="520" cy="90" r="46" fill="#ffffff" opacity="0.25"/>
<path d="M0 330 Q160 270 320 320 T640 300 V420 H0Z" fill="#000" opacity="0.18"/>
<path d="M0 360 Q200 310 380 355 T640 340 V420 H0Z" fill="#000" opacity="0.18"/>
<text x="320" y="215" font-size="86" text-anchor="middle" fill="#ffffff" opacity="0.92">${glyph}</text>
<rect x="0" y="330" width="640" height="90" fill="#0f2747" opacity="0.82"/>
<text x="24" y="366" font-size="22" font-weight="700" fill="#ffffff">${esc(title)}</text>
<text x="24" y="394" font-size="14" fill="#cbd5e1">${esc(caption)}</text>
<text x="616" y="30" font-size="12" fill="#ffffff" text-anchor="end" opacity="0.85">Geo-tagged photo - demo evidence (sample)</text></svg>`;
}
function storeProof(svg) {
  fs.mkdirSync(proofDir, { recursive: true });
  const hex = crypto.createHash("sha256").update(svg).digest("hex");
  fs.writeFileSync(path.join(proofDir, `${hex}.svg`), svg);
  return { uri: `/api/proof/${hex}.svg`, hash: "0x" + hex };
}

async function main() {
  const signers = await hre.ethers.getSigners();
  const [admin, asha, green, anna, seva, d1, d2, d3, d4, d5] = signers;
  const { chainId } = await hre.ethers.provider.getNetwork();
  const dep = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "web", "src", "contracts", "deployments.json"), "utf8"))[String(chainId)];
  const pt = await hre.ethers.getContractAt("PhilanthroTech", dep.address);
  const tx = async (p) => (await p).wait();

  console.log("Registering NGOs ...");
  await tx(pt.connect(asha).registerNgo("Asha Kiran Education Trust", "KA/TRUST/2016/0418", "Runs after-school learning centres and libraries in rural Karnataka since 2016."));
  await tx(pt.connect(green).registerNgo("GreenRoots Foundation", "KA/SOC/2018/1177", "Community-led afforestation and water conservation across the Cauvery basin."));
  await tx(pt.connect(anna).registerNgo("Annapurna Food Bank", "KA/TRUST/2014/0931", "Collects surplus food and serves hot meals to families in Bengaluru slums."));
  await tx(pt.connect(seva).registerNgo("Seva Health Mission", "KA/SOC/2024/0562", "Mobile primary-care clinics for migrant worker settlements."));
  await advance(0.4);
  await tx(pt.connect(admin).reviewNgo(asha.address, true));
  await tx(pt.connect(admin).reviewNgo(green.address, true));
  await tx(pt.connect(admin).reviewNgo(anna.address, true));
  // Seva Health Mission stays pending so the admin queue has something to review.

  console.log("Creating campaigns ...");
  await advance(1);
  await tx(pt.connect(asha).createCampaign("Books and Benches for 12 Rural Schools",
    "Government school classrooms in Chikkaballapur lack textbooks and seating. We will supply textbooks, build benches and set up three small village libraries.",
    "Education", ["Buy and distribute 600 textbooks", "Build 120 classroom benches", "Set up 3 village libraries"], [E(1.5), E(1.5), E(1)]));
  await tx(pt.connect(green).createCampaign("Plant 10,000 Saplings along the Cauvery",
    "Native-species plantation drive with local farmers, including a 90-day survival survey so the impact is measured, not assumed.",
    "Environment", ["Set up sapling nursery", "Plant first 5,000 saplings", "Plant next 5,000 and run survival survey"], [E(1), E(2.5), E(2.5)]));
  await tx(pt.connect(anna).createCampaign("Meals for 1,000 Families",
    "Three months of groceries and kitchen running costs so 1,000 families get a hot meal every day.",
    "Hunger", ["Month 1 groceries and kitchen", "Month 2 groceries and kitchen", "Month 3 groceries and kitchen"], [E(1), E(1), E(1)]));
  await tx(pt.connect(green).createCampaign("Clean Water for 5 Villages",
    "Survey borewell sites and install community filtration units so five villages get safe drinking water.",
    "Water", ["Survey and borewell sites", "Install 5 filtration units"], [E(0.8), E(3.2)]));
  await tx(pt.connect(asha).createCampaign("Mobile Eye-Care Camps",
    "Six free eye-check camps with spectacles for 300 people who cannot afford them.",
    "Health", ["Run 6 eye-check camps", "Distribute 300 spectacles"], [E(1.2), E(1.2)]));

  console.log("Donations ...");
  await advance(0.6);
  await tx(pt.connect(d1).donate(4, { value: E(1.2) }));
  await tx(pt.connect(d2).donate(0, { value: E(1.0) }));
  await tx(pt.connect(d3).donate(2, { value: E(1.0) }));
  await advance(0.7);
  await tx(pt.connect(d4).donate(1, { value: E(0.5) }));
  await tx(pt.connect(d1).donate(2, { value: E(0.6) }));
  await tx(pt.connect(d5).donate(4, { value: E(1.2) }));
  await advance(1.2);
  await tx(pt.connect(d3).donate(0, { value: E(0.8) }));
  await tx(pt.connect(d2).donate(1, { value: E(0.7) }));
  await tx(pt.connect(d4).donate(2, { value: E(0.4) }));
  await tx(pt.connect(d5).donate(3, { value: E(0.5) }));
  await advance(1.5);
  await tx(pt.connect(d1).donate(0, { value: E(0.5) }));
  await tx(pt.connect(d5).donate(1, { value: E(0.8) }));
  await tx(pt.connect(d2).donate(3, { value: E(0.25) }));
  await advance(1);
  await tx(pt.connect(d3).donate(0, { value: E(0.9) }));

  console.log("Proofs and reviews ...");
  const submit = async (signer, cid, idx, proof, note) => tx(pt.connect(signer).submitProof(cid, idx, proof.uri, proof.hash, note));

  // C4 Eye-care: both milestones approved -> completed
  await advance(0.8);
  await submit(asha, 4, 0, storeProof(photoSvg({ title: "6 eye-check camps completed", caption: "Chikkaballapur taluk, 412 people screened", c1: "#1d4ed8", c2: "#0ea5a4", glyph: "&#128065;" })), "All six camps held; attendance sheets with the district health officer.");
  await advance(0.3);
  await tx(pt.connect(admin).reviewMilestone(4, 0, true, "Photos and attendance verified."));
  await advance(1);
  await submit(asha, 4, 1, storeProof(invoiceSvg({ vendor: "Lens & Frame Optical Works", no: "LF-20418", date: "11 Dec 2026", lines: [["Prescription spectacles", 300, 3900], ["Cases and cleaning kits", 300, 120]], note: "Delivered to 300 beneficiaries; acknowledgement list attached." })), "Spectacles distributed; invoice attached.");
  await advance(0.3);
  await tx(pt.connect(admin).reviewMilestone(4, 1, true, "Invoice matches the beneficiary list."));

  // C0 Books: m0 approved, m1 submitted (pending review)
  await submit(asha, 0, 0, storeProof(invoiceSvg({ vendor: "Sapna Book House", no: "SBH-77231", date: "03 Dec 2026", lines: [["Class 6-8 textbook sets", 600, 2150]], note: "Delivered to 12 schools; receipts signed by headmasters." })), "600 textbook sets bought and delivered.");
  await advance(0.2);
  await tx(pt.connect(admin).reviewMilestone(0, 0, true, "Bill and school receipts verified."));
  await advance(0.8);
  await submit(asha, 0, 1, storeProof(photoSvg({ title: "120 benches installed", caption: "Government Higher Primary School, Gauribidanur", c1: "#b45309", c2: "#78350f", glyph: "&#129681;" })), "Benches installed in 12 schools; photos from 4 of them attached.");

  // C1 Saplings: m0 approved
  await submit(green, 1, 0, storeProof(photoSvg({ title: "Sapling nursery ready", caption: "Native species nursery, Srirangapatna", c1: "#15803d", c2: "#14532d", glyph: "&#127807;" })), "Nursery set up with 12,000 saplings.");
  await advance(0.2);
  await tx(pt.connect(admin).reviewMilestone(1, 0, true, "Nursery visit photos verified."));

  // C2 Meals: m0 approved, m1 rejected
  await submit(anna, 2, 0, storeProof(invoiceSvg({ vendor: "Basavanagudi Wholesale Mart", no: "BWM-9034", date: "02 Dec 2026", lines: [["Rice (25 kg)", 140, 1450], ["Toor dal (10 kg)", 90, 1280], ["Cooking oil (15 L)", 40, 1950]], note: "Month 1 stock for the community kitchen." })), "Month 1 groceries purchased.");
  await advance(0.2);
  await tx(pt.connect(admin).reviewMilestone(2, 0, true, "Invoice verified."));
  await advance(0.6);
  await submit(anna, 2, 1, storeProof(invoiceSvg({ vendor: "Basavanagudi Wholesale Mart", no: "BWM-9102", date: "09 Dec 2026", lines: [["Rice (25 kg)", 100, 1450], ["Toor dal (10 kg)", 50, 1280]], note: "Month 2 stock (partial)." })), "Month 2 groceries purchased.");
  await advance(0.2);
  await tx(pt.connect(admin).reviewMilestone(2, 1, false, "Invoice total is lower than the amount claimed. Please attach the remaining bills."));

  // bring chain time up to "now" so new actions look current
  const latest = await hre.ethers.provider.getBlock("latest");
  const gap = Date.now() / 1000 - Number(latest.timestamp);
  if (gap > 0) await advance(gap / DAY);
  console.log("Done. Chain time:", new Date(Number((await hre.ethers.provider.getBlock("latest")).timestamp) * 1000).toISOString());
}

main().catch((e) => { console.error(e); process.exit(1); });
