import type { Address, Hex } from "viem";
import { abi, contractAddress, publicClient } from "./chain";
import { MilestoneStatus, NgoStatus, type Campaign, type Donation, type Milestone, type Ngo, type Stats } from "./types";

const read = <T,>(functionName: string, args: unknown[] = []) =>
  publicClient.readContract({ address: contractAddress, abi, functionName, args } as never) as Promise<T>;

export const getCampaignCount = async () => Number(await read<bigint>("campaignCount"));
export const getCampaign = (id: number | bigint) => read<Campaign>("getCampaign", [BigInt(id)]);
export const getMilestones = (id: number | bigint) => read<Milestone[]>("getMilestones", [BigInt(id)]);
export const getDonation = (id: number | bigint) => read<Donation>("getDonation", [BigInt(id)]);
export const getNgo = (addr: Address) => read<Ngo>("getNgo", [addr]);
export const getTrust = async (addr: Address) => Number(await read<bigint>("trustScore", [addr]));

export async function getCampaigns(): Promise<Campaign[]> {
  const n = await getCampaignCount();
  const list = await Promise.all(Array.from({ length: n }, (_, i) => getCampaign(i)));
  return list.reverse();
}

export async function getNgos(): Promise<(Ngo & { trust: number })[]> {
  const addrs = await read<Address[]>("getNgoList");
  const list = await Promise.all(addrs.map(async (a) => ({ ...(await getNgo(a)), trust: await getTrust(a) })));
  return list;
}

export async function getCampaignDonations(id: number | bigint): Promise<Donation[]> {
  const ids = await read<bigint[]>("getCampaignDonationIds", [BigInt(id)]);
  const list = await Promise.all(ids.map((d) => getDonation(d)));
  return list.reverse();
}

export async function getDonorDonations(donor: Address): Promise<Donation[]> {
  const ids = await read<bigint[]>("getDonorDonationIds", [donor]);
  const list = await Promise.all(ids.map((d) => getDonation(d)));
  return list.reverse();
}

export const getNgoCampaignIds = (ngo: Address) => read<bigint[]>("getNgoCampaignIds", [ngo]);

export async function isVerifier(addr: Address): Promise<boolean> {
  const role = await read<Hex>("VERIFIER_ROLE");
  return read<boolean>("hasRole", [role, addr]);
}

export async function getStats(): Promise<Stats> {
  const [totalRaised, totalReleased, campaigns, donations, ngos] = await Promise.all([
    read<bigint>("totalRaised"), read<bigint>("totalReleased"), read<bigint>("campaignCount"),
    read<bigint>("donationCount"), getNgos(),
  ]);
  return {
    totalRaised, totalReleased, campaigns: Number(campaigns), donations: Number(donations),
    verifiedNgos: ngos.filter((n) => n.status === NgoStatus.Verified).length,
    milestonesApproved: ngos.reduce((a, n) => a + n.approved, 0),
  };
}

export interface ReviewItem { campaign: Campaign; index: number; milestone: Milestone; ngo: Ngo }

/** Every milestone currently waiting for a verifier decision. */
export async function getPendingReviews(): Promise<ReviewItem[]> {
  const campaigns = await getCampaigns();
  const out: ReviewItem[] = [];
  await Promise.all(
    campaigns.map(async (c) => {
      const [ms, ngo] = await Promise.all([getMilestones(c.id), getNgo(c.ngo)]);
      ms.forEach((m, index) => { if (m.status === MilestoneStatus.Submitted) out.push({ campaign: c, index, milestone: m, ngo }); });
    }),
  );
  return out.sort((a, b) => Number(a.milestone.submittedAt - b.milestone.submittedAt));
}

/** Transaction hash of a donation (found from the on-chain event, so receipts can link to the exact transaction). */
export async function getDonationTx(donationId: bigint): Promise<Hex | undefined> {
  const logs = await publicClient.getContractEvents({
    address: contractAddress, abi, eventName: "DonationReceived", args: { donationId }, fromBlock: 0n,
  } as never);
  return (logs[0] as { transactionHash?: Hex } | undefined)?.transactionHash;
}

export const milestoneUiState = (ms: Milestone[], i: number): "locked" | "open" | "review" | "approved" | "changes" => {
  const m = ms[i];
  if (m.status === MilestoneStatus.Approved) return "approved";
  if (m.status === MilestoneStatus.Submitted) return "review";
  if (m.status === MilestoneStatus.Rejected) return "changes";
  if (i > 0 && ms[i - 1].status !== MilestoneStatus.Approved) return "locked";
  return "open";
};
