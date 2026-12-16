import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const runtime = "nodejs";

const ALLOWED: Record<string, string> = {
  "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf", "image/svg+xml": "svg",
};
const MAX_BYTES = 5 * 1024 * 1024;
const PROOF_DIR = path.join(process.cwd(), ".data", "proofs");

/**
 * Stores a proof file and returns { uri, hash }.
 * The SHA-256 of the file is what gets recorded on-chain, so anyone can later re-hash the file and compare.
 * If PINATA_JWT is set the file is also pinned to IPFS and the ipfs:// URI is returned.
 */
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  const ext = ALLOWED[file.type];
  if (!ext) return NextResponse.json({ error: "Only PNG, JPG, WEBP, SVG or PDF files are allowed." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File is larger than 5 MB." }, { status: 400 });

  const buf = Buffer.from(await file.arrayBuffer());
  const hex = createHash("sha256").update(buf).digest("hex");
  const name = `${hex}.${ext}`;

  await mkdir(PROOF_DIR, { recursive: true });
  await writeFile(path.join(PROOF_DIR, name), buf);
  let uri = `/api/proof/${name}`;

  const jwt = process.env.PINATA_JWT;
  if (jwt) {
    try {
      const fd = new FormData();
      fd.append("file", new Blob([buf], { type: file.type }), name);
      const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", { method: "POST", headers: { Authorization: `Bearer ${jwt}` }, body: fd });
      if (res.ok) uri = `ipfs://${(await res.json()).IpfsHash}`;
    } catch { /* fall back to local storage */ }
  }
  return NextResponse.json({ uri, hash: `0x${hex}`, name: file.name, size: file.size, type: file.type });
}
