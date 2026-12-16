import type { Address, Hex } from "viem";

export enum NgoStatus { None = 0, Pending = 1, Verified = 2, Rejected = 3 }
export enum MilestoneStatus { Pending = 0, Submitted = 1, Approved = 2, Rejected = 3 }

export interface Ngo {
  wallet: Address; name: string; regNo: string; description: string; status: NgoStatus;
  registeredAt: bigint; approved: number; rejected: number; campaigns: number; totalReleased: bigint;
}
export interface Milestone {
  title: string; amount: bigint; status: MilestoneStatus; proofURI: string; proofHash: Hex;
  note: string; reviewNote: string; submittedAt: bigint; reviewedAt: bigint; attempts: number;
}
export interface Campaign {
  id: bigint; ngo: Address; title: string; description: string; category: string; target: bigint;
  raised: bigint; released: bigint; createdAt: bigint; completed: boolean; milestoneCount: number; donationCount: number;
}
export interface Donation { id: bigint; campaignId: bigint; donor: Address; amount: bigint; timestamp: bigint }
export interface Stats { totalRaised: bigint; totalReleased: bigint; campaigns: number; donations: number; verifiedNgos: number; milestonesApproved: number }
