"use client";
import { useQueryClient } from "@tanstack/react-query";
import type { Hex } from "viem";
import { abi, contractAddress, publicClient } from "./chain";
import { friendlyError } from "./errors";
import { useWallet } from "./wallet";
import { useToast } from "@/components/Toaster";

interface SendOpts {
  functionName: string;
  args?: unknown[];
  value?: bigint;
  pending: string;
  success: string;
}

/** Simulate -> sign -> wait for confirmation, with toasts and automatic data refresh. */
export function useTx() {
  const { walletClient, address } = useWallet();
  const qc = useQueryClient();
  const toast = useToast();

  return async function send(o: SendOpts): Promise<Hex> {
    if (!walletClient || !address) throw new Error("Connect your wallet first.");
    const id = toast.loading(o.pending, "Check your wallet if it asks you to confirm.");
    try {
      const { request } = await publicClient.simulateContract({
        address: contractAddress, abi, functionName: o.functionName, args: o.args, value: o.value, account: address,
      } as never);
      const hash = await walletClient.writeContract(request as never);
      toast.update(id, "Confirming on the blockchain…");
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error("The transaction failed.");
      await qc.invalidateQueries();
      toast.success(id, o.success, hash);
      return hash;
    } catch (e) {
      toast.error(id, friendlyError(e));
      throw e;
    }
  };
}
