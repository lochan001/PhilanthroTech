const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const { chainId } = await hre.ethers.provider.getNetwork();
  console.log(`Deploying PhilanthroTech from ${deployer.address} on chain ${chainId} ...`);

  const factory = await hre.ethers.getContractFactory("PhilanthroTech");
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  const receipt = await contract.deploymentTransaction().wait();
  console.log(`PhilanthroTech deployed to ${address} (block ${receipt.blockNumber})`);

  // Export ABI + address for the web app
  const outDir = path.join(__dirname, "..", "web", "src", "contracts");
  fs.mkdirSync(outDir, { recursive: true });
  const artifact = await hre.artifacts.readArtifact("PhilanthroTech");
  fs.writeFileSync(path.join(outDir, "PhilanthroTech.abi.json"), JSON.stringify(artifact.abi, null, 2));

  const depFile = path.join(outDir, "deployments.json");
  const deployments = fs.existsSync(depFile) ? JSON.parse(fs.readFileSync(depFile, "utf8")) : {};
  deployments[String(chainId)] = { address, deployer: deployer.address, block: receipt.blockNumber };
  fs.writeFileSync(depFile, JSON.stringify(deployments, null, 2));
  console.log(`Wrote ${path.relative(process.cwd(), depFile)}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
