import { BaseError, ContractFunctionRevertedError } from "viem";

export function friendlyError(e: unknown): string {
  if (e instanceof BaseError) {
    const revert = e.walk((err) => err instanceof ContractFunctionRevertedError) as ContractFunctionRevertedError | null;
    if (revert) {
      if (revert.data?.errorName === "AccessControlUnauthorizedAccount") return "Your account is not allowed to do this.";
      if (revert.reason) return revert.reason;
      if (revert.data?.errorName) return revert.data.errorName;
    }
    if (/User rejected|denied transaction/i.test(e.message)) return "You cancelled the request in your wallet.";
    if (/insufficient funds/i.test(e.message)) return "Your wallet does not have enough funds for this transaction.";
    return e.shortMessage || e.message;
  }
  if (e instanceof Error) return e.message;
  return "Something went wrong. Please try again.";
}
