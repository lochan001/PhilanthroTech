import { createPublicClient, defineChain, http, type Address, type Chain } from "viem";
import { sepolia } from "viem/chains";
import deployments from "@/contracts/deployments.json";
import abiJson from "@/contracts/PhilanthroTech.abi.json";
import type { Abi } from "viem";

export const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 31337);
export const isLocal = CHAIN_ID === 31337;
const RPC = process.env.NEXT_PUBLIC_RPC_URL;

const localChain = defineChain({
  id: 31337,
  name: "Local test network",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [RPC ?? "http://127.0.0.1:8545"] } },
});

export const chain: Chain = isLocal
  ? localChain
  : ({ ...sepolia, rpcUrls: { default: { http: [RPC ?? sepolia.rpcUrls.default.http[0]] } } } as Chain);

export const abi = abiJson as Abi;

export const contractAddress = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ??
  (deployments as Record<string, { address: string }>)[String(CHAIN_ID)]?.address ??
  "0x0000000000000000000000000000000000000000") as Address;

export const publicClient = createPublicClient({
  chain,
  transport: http(undefined, { batch: true }),
  pollingInterval: isLocal ? 400 : 4000,
});

export const explorerTx = (hash: string) =>
  isLocal ? undefined : `${chain.blockExplorers?.default.url ?? "https://sepolia.etherscan.io"}/tx/${hash}`;

export const chainLabel = isLocal ? "Local test network" : chain.name;
