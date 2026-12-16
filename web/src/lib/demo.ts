import { getAddress, type Address } from "viem";

// Well-known Hardhat test accounts. Used ONLY in local demo mode; their keys are public, never use them on a real network.
export interface DemoAccount { address: Address; name: string; role: "Verifier" | "NGO" | "Donor" | "New NGO"; hint: string }

const a = (x: string) => getAddress(x.toLowerCase());

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { address: a("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"), name: "Platform verifier", role: "Verifier", hint: "Approves NGOs and milestone proofs" },
  { address: a("0x70997970C51812dc3A010C7d01b50e0d17dc79C8"), name: "Asha Kiran Education Trust", role: "NGO", hint: "Verified NGO" },
  { address: a("0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"), name: "GreenRoots Foundation", role: "NGO", hint: "Verified NGO" },
  { address: a("0x90F79bf6EB2c4f870365E785982E1f101E93b906"), name: "Annapurna Food Bank", role: "NGO", hint: "Verified NGO" },
  { address: a("0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"), name: "Seva Health Mission", role: "NGO", hint: "Application pending review" },
  { address: a("0xBcd4042DE499D14e55001CcbB24a551F3b954096"), name: "New organisation", role: "New NGO", hint: "Not registered yet" },
  { address: a("0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc"), name: "Aarav (donor)", role: "Donor", hint: "Has donated before" },
  { address: a("0x976EA74026E726554dB657fA54763abd0C3a0aa9"), name: "Meera (donor)", role: "Donor", hint: "Has donated before" },
  { address: a("0x14dC79964da2C08b23698B3D3cc7Ca32193d9955"), name: "Rohan (donor)", role: "Donor", hint: "Has donated before" },
  { address: a("0x23618e81E3f5cdF7f54C3d65f7FBc0aBf5B21E8f"), name: "Ananya (donor)", role: "Donor", hint: "Has donated before" },
  { address: a("0x71bE63f3384f5fb98995898A86B02Fb2426c5788"), name: "Kabir (new donor)", role: "Donor", hint: "No donations yet" },
];
