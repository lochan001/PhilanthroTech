const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

const E = (v) => ethers.parseEther(String(v));
const HASH = ethers.id("proof-file");

async function deployFixture() {
  const [admin, ngo, ngo2, donor, donor2, stranger] = await ethers.getSigners();
  const pt = await (await ethers.getContractFactory("PhilanthroTech")).deploy();
  await pt.waitForDeployment();
  return { pt, admin, ngo, ngo2, donor, donor2, stranger };
}

async function verifiedNgoFixture() {
  const f = await deployFixture();
  await f.pt.connect(f.ngo).registerNgo("Asha Kiran Trust", "REG/2019/118", "Education for rural children");
  await f.pt.connect(f.admin).reviewNgo(f.ngo.address, true);
  return f;
}

async function campaignFixture() {
  const f = await verifiedNgoFixture();
  await f.pt.connect(f.ngo).createCampaign("Books and Benches", "Desc", "Education", ["Textbooks", "Benches"], [E(1), E(2)]);
  return f;
}

describe("PhilanthroTech", () => {
  describe("NGO registry", () => {
    it("registers an NGO as pending and lets the verifier approve it", async () => {
      const { pt, ngo, admin } = await loadFixture(deployFixture);
      await expect(pt.connect(ngo).registerNgo("Asha", "REG1", "d")).to.emit(pt, "NgoRegistered").withArgs(ngo.address, "Asha");
      expect((await pt.getNgo(ngo.address)).status).to.equal(1n); // Pending
      await expect(pt.connect(admin).reviewNgo(ngo.address, true)).to.emit(pt, "NgoReviewed");
      expect((await pt.getNgo(ngo.address)).status).to.equal(2n); // Verified
      expect(await pt.ngoCount()).to.equal(1n);
    });

    it("blocks non-verifiers from reviewing NGOs", async () => {
      const { pt, ngo, stranger } = await loadFixture(deployFixture);
      await pt.connect(ngo).registerNgo("Asha", "REG1", "d");
      await expect(pt.connect(stranger).reviewNgo(ngo.address, true)).to.be.revertedWithCustomError(pt, "AccessControlUnauthorizedAccount");
    });

    it("allows a rejected NGO to re-apply without duplicating the list", async () => {
      const { pt, ngo, admin } = await loadFixture(deployFixture);
      await pt.connect(ngo).registerNgo("Asha", "REG1", "d");
      await pt.connect(admin).reviewNgo(ngo.address, false);
      await pt.connect(ngo).registerNgo("Asha Trust", "REG1", "better description");
      expect((await pt.getNgo(ngo.address)).status).to.equal(1n);
      expect(await pt.ngoCount()).to.equal(1n);
    });

    it("rejects duplicate registration and empty details", async () => {
      const { pt, ngo } = await loadFixture(deployFixture);
      await expect(pt.connect(ngo).registerNgo("", "REG", "d")).to.be.revertedWith("Name required (max 80 chars)");
      await pt.connect(ngo).registerNgo("Asha", "REG1", "d");
      await expect(pt.connect(ngo).registerNgo("Asha", "REG1", "d")).to.be.revertedWith("Already registered");
    });
  });

  describe("Campaigns", () => {
    it("only verified NGOs can create campaigns", async () => {
      const { pt, ngo, stranger } = await loadFixture(verifiedNgoFixture);
      await expect(pt.connect(stranger).createCampaign("T", "d", "c", ["m"], [E(1)])).to.be.revertedWith("Only verified NGOs can create campaigns");
      await expect(pt.connect(ngo).createCampaign("T", "d", "c", ["m"], [E(1)])).to.emit(pt, "CampaignCreated").withArgs(0, ngo.address, E(1), 1);
    });

    it("sets the target to the sum of milestones and validates input", async () => {
      const { pt, ngo } = await loadFixture(verifiedNgoFixture);
      await pt.connect(ngo).createCampaign("T", "d", "c", ["a", "b"], [E(1), E(2)]);
      expect((await pt.getCampaign(0)).target).to.equal(E(3));
      await expect(pt.connect(ngo).createCampaign("T", "d", "c", [], [])).to.be.revertedWith("1 to 10 milestones required");
      await expect(pt.connect(ngo).createCampaign("T", "d", "c", ["a"], [E(1), E(2)])).to.be.revertedWith("Milestone arrays differ in length");
      await expect(pt.connect(ngo).createCampaign("T", "d", "c", ["a"], [0])).to.be.revertedWith("Milestone amount must be > 0");
    });
  });

  describe("Donations", () => {
    it("holds funds in escrow and records a receipt", async () => {
      const { pt, donor } = await loadFixture(campaignFixture);
      await expect(pt.connect(donor).donate(0, { value: E(1) })).to.emit(pt, "DonationReceived").withArgs(0, 0, donor.address, E(1));
      expect(await ethers.provider.getBalance(await pt.getAddress())).to.equal(E(1));
      const d = await pt.getDonation(0);
      expect(d.donor).to.equal(donor.address);
      expect(d.amount).to.equal(E(1));
      expect((await pt.getCampaignDonationIds(0)).length).to.equal(1);
      expect((await pt.getDonorDonationIds(donor.address)).length).to.equal(1);
      expect(await pt.totalRaised()).to.equal(E(1));
    });

    it("rejects zero, over-target and unknown-campaign donations", async () => {
      const { pt, donor } = await loadFixture(campaignFixture);
      await expect(pt.connect(donor).donate(0, { value: 0 })).to.be.revertedWith("Donation must be > 0");
      await expect(pt.connect(donor).donate(0, { value: E(3.5) })).to.be.revertedWith("Exceeds campaign target");
      await expect(pt.connect(donor).donate(9, { value: E(1) })).to.be.revertedWith("Campaign not found");
    });
  });

  describe("Milestone release", () => {
    it("releases an instalment only after the verifier approves the proof", async () => {
      const { pt, ngo, admin, donor } = await loadFixture(campaignFixture);
      await pt.connect(donor).donate(0, { value: E(3) });

      await expect(pt.connect(ngo).submitProof(0, 0, "/api/proof/x", HASH, "bought books")).to.emit(pt, "ProofSubmitted");
      const before = await ethers.provider.getBalance(ngo.address);
      await expect(pt.connect(admin).reviewMilestone(0, 0, true, "Looks good")).to.emit(pt, "FundsReleased").withArgs(0, 0, ngo.address, E(1));
      expect((await ethers.provider.getBalance(ngo.address)) - before).to.equal(E(1));
      expect((await pt.getCampaign(0)).released).to.equal(E(1));
      expect((await pt.getMilestones(0))[0].status).to.equal(2n); // Approved
      expect(await pt.totalReleased()).to.equal(E(1));
    });

    it("does not release funds for a rejected proof and lets the NGO resubmit", async () => {
      const { pt, ngo, admin, donor } = await loadFixture(campaignFixture);
      await pt.connect(donor).donate(0, { value: E(3) });
      await pt.connect(ngo).submitProof(0, 0, "/api/proof/a", HASH, "n");
      await pt.connect(admin).reviewMilestone(0, 0, false, "Bill unreadable");
      expect((await pt.getMilestones(0))[0].status).to.equal(3n); // Rejected
      expect((await pt.getMilestones(0))[0].reviewNote).to.equal("Bill unreadable");
      expect((await pt.getCampaign(0)).released).to.equal(0n);
      await pt.connect(ngo).submitProof(0, 0, "/api/proof/b", ethers.id("better"), "clearer bill");
      expect((await pt.getMilestones(0))[0].attempts).to.equal(2n);
    });

    it("enforces order, ownership and permissions", async () => {
      const { pt, ngo, ngo2, admin, donor, stranger } = await loadFixture(campaignFixture);
      await pt.connect(donor).donate(0, { value: E(3) });
      await expect(pt.connect(ngo).submitProof(0, 1, "u", HASH, "")).to.be.revertedWith("Previous milestone not approved");
      await expect(pt.connect(stranger).submitProof(0, 0, "u", HASH, "")).to.be.revertedWith("Only the campaign NGO");
      await pt.connect(ngo).submitProof(0, 0, "u", HASH, "");
      await expect(pt.connect(stranger).reviewMilestone(0, 0, true, "")).to.be.revertedWithCustomError(pt, "AccessControlUnauthorizedAccount");
      await expect(pt.connect(admin).reviewMilestone(0, 1, true, "")).to.be.revertedWith("No proof to review");
    });

    it("cannot approve a milestone before enough funds are raised", async () => {
      const { pt, ngo, admin, donor } = await loadFixture(campaignFixture);
      await pt.connect(donor).donate(0, { value: E(0.5) });
      await pt.connect(ngo).submitProof(0, 0, "u", HASH, "");
      await expect(pt.connect(admin).reviewMilestone(0, 0, true, "")).to.be.revertedWith("Not enough funds raised yet");
      await pt.connect(donor).donate(0, { value: E(0.5) });
      await expect(pt.connect(admin).reviewMilestone(0, 0, true, "")).to.emit(pt, "FundsReleased");
    });

    it("completes the campaign when all milestones are approved and empties the escrow", async () => {
      const { pt, ngo, admin, donor } = await loadFixture(campaignFixture);
      await pt.connect(donor).donate(0, { value: E(3) });
      await pt.connect(ngo).submitProof(0, 0, "u", HASH, "");
      await pt.connect(admin).reviewMilestone(0, 0, true, "");
      await pt.connect(ngo).submitProof(0, 1, "u2", HASH, "");
      await expect(pt.connect(admin).reviewMilestone(0, 1, true, "")).to.emit(pt, "CampaignCompleted").withArgs(0);
      expect((await pt.getCampaign(0)).completed).to.equal(true);
      expect(await ethers.provider.getBalance(await pt.getAddress())).to.equal(0n);
      await expect(pt.connect(donor).donate(0, { value: 1 })).to.be.revertedWith("Campaign completed");
    });
  });

  describe("Trust score", () => {
    it("is 0 for unverified, 50 when verified, +10 per approval, -10 per rejection", async () => {
      const { pt, ngo, admin, donor, ngo2 } = await loadFixture(campaignFixture);
      expect(await pt.trustScore(ngo2.address)).to.equal(0n);
      expect(await pt.trustScore(ngo.address)).to.equal(50n);
      await pt.connect(donor).donate(0, { value: E(3) });
      await pt.connect(ngo).submitProof(0, 0, "u", HASH, "");
      await pt.connect(admin).reviewMilestone(0, 0, false, "no");
      expect(await pt.trustScore(ngo.address)).to.equal(40n);
      await pt.connect(ngo).submitProof(0, 0, "u", HASH, "");
      await pt.connect(admin).reviewMilestone(0, 0, true, "ok");
      expect(await pt.trustScore(ngo.address)).to.equal(50n);
    });
  });
});
