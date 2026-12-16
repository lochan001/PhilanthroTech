"use client";
import { useQuery } from "@tanstack/react-query";
import type { Address } from "viem";
import { publicClient } from "./chain";
import * as d from "./data";

const live = { refetchInterval: 6000, staleTime: 3000 };

export const useStats = () => useQuery({ queryKey: ["stats"], queryFn: d.getStats, ...live });
export const useCampaigns = () => useQuery({ queryKey: ["campaigns"], queryFn: d.getCampaigns, ...live });
export const useCampaign = (id?: number) => useQuery({ queryKey: ["campaign", id], queryFn: () => d.getCampaign(id!), enabled: id !== undefined, ...live });
export const useMilestones = (id?: number) => useQuery({ queryKey: ["milestones", id], queryFn: () => d.getMilestones(id!), enabled: id !== undefined, ...live });
export const useCampaignDonations = (id?: number) => useQuery({ queryKey: ["campaignDonations", id], queryFn: () => d.getCampaignDonations(id!), enabled: id !== undefined, ...live });
export const useDonation = (id?: number) => useQuery({ queryKey: ["donation", id], queryFn: () => d.getDonation(id!), enabled: id !== undefined, retry: false });
export const useDonationTx = (id?: number) => useQuery({ queryKey: ["donationTx", id], queryFn: () => d.getDonationTx(BigInt(id!)), enabled: id !== undefined, staleTime: Infinity });
export const useNgos = () => useQuery({ queryKey: ["ngos"], queryFn: d.getNgos, ...live });
export const useNgo = (a?: Address) => useQuery({ queryKey: ["ngo", a], queryFn: () => d.getNgo(a!), enabled: !!a, ...live });
export const useTrust = (a?: Address) => useQuery({ queryKey: ["trust", a], queryFn: () => d.getTrust(a!), enabled: !!a, ...live });
export const useDonorDonations = (a?: Address) => useQuery({ queryKey: ["donorDonations", a], queryFn: () => d.getDonorDonations(a!), enabled: !!a, ...live });
export const useNgoCampaignIds = (a?: Address) => useQuery({ queryKey: ["ngoCampaignIds", a], queryFn: () => d.getNgoCampaignIds(a!), enabled: !!a, ...live });
export const useIsVerifier = (a?: Address) => useQuery({ queryKey: ["isVerifier", a], queryFn: () => d.isVerifier(a!), enabled: !!a, staleTime: 30000 });
export const usePendingReviews = () => useQuery({ queryKey: ["pendingReviews"], queryFn: d.getPendingReviews, ...live });
export const useBalance = (a?: Address) => useQuery({ queryKey: ["balance", a], queryFn: () => publicClient.getBalance({ address: a! }), enabled: !!a, refetchInterval: 8000 });
