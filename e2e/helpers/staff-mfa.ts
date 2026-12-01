import { createHmac } from "node:crypto";
import { expect, type Page } from "@playwright/test";

let usedCounter: number | undefined;

export function generateFixtureTotp(
  secret: string,
  time = Math.floor(Date.now() / 30_000),
): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = secret
    .toUpperCase()
    .split("")
    .map((character) => {
      const index = alphabet.indexOf(character);
      if (index < 0) throw new Error("Invalid fixture authenticator secret");
      return index.toString(2).padStart(5, "0");
    })
    .join("");
  const bytes = Buffer.from(bits.match(/.{8}/g)?.map((byte) => parseInt(byte, 2)) ?? []);
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(time));
  const digest = createHmac("sha1", bytes).update(message).digest();
  const tail = digest[digest.length - 1];
  if (tail === undefined) throw new Error("Invalid fixture authenticator digest");
  return ((digest.readUInt32BE(tail & 15) & 0x7fffffff) % 1_000_000).toString().padStart(6, "0");
}

/** Synthetic secret matches only the backend's guarded loopback fixture command. */
export async function completeStaffMfa(page: Page) {
  const counter = () => Math.floor(Date.now() / 30_000);
  if (usedCounter === counter())
    await expect.poll(counter, { timeout: 35_000 }).not.toBe(usedCounter);
  const time = counter();
  const code = generateFixtureTotp(
    process.env.FOUNDATION_STAFF_TOTP_SECRET ?? "JBSWY3DPEHPK3PXP",
    time,
  );
  await page.getByLabel("6-Digit Authenticator Code").fill(code);
  await page.getByRole("button", { name: "Verify and Access Console" }).click();
  usedCounter = time;
}
