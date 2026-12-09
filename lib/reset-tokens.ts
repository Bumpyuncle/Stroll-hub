import "server-only";
import { createHash, randomBytes } from "node:crypto";

export const RESET_TOKEN_MINUTES = 60;
export const MAX_RESET_REQUESTS_PER_HOUR = 3;

// 32 random bytes = impossible to guess. The raw token goes in the email link,
// only its hash is saved in the database.
export function createResetToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
