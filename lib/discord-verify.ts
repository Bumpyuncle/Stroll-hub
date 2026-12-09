import "server-only";
import { createPublicKey, verify } from "node:crypto";

// Discord signs every request with Ed25519. We must check the signature,
// otherwise Discord refuses to use the endpoint (and anyone could call it).
const SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex"); // DER header for a raw Ed25519 key

export function verifyDiscordRequest(body: string, signature: string | null, timestamp: string | null) {
  const publicKeyHex = process.env.DISCORD_PUBLIC_KEY;
  if (!publicKeyHex || !signature || !timestamp) return false;
  try {
    const key = createPublicKey({
      key: Buffer.concat([SPKI_PREFIX, Buffer.from(publicKeyHex, "hex")]),
      format: "der",
      type: "spki",
    });
    return verify(null, Buffer.from(timestamp + body), key, Buffer.from(signature, "hex"));
  } catch {
    return false;
  }
}
