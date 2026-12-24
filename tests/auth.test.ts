import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, hashToken, generateSecureToken } from "../src/lib/auth";
import { registerSchema } from "../src/lib/validation";
import { calculateAge, sortPairIds } from "../src/lib/utils";

describe("Campus Cupid Auth & Security", () => {
  it("hashes and verifies passwords securely with bcrypt", async () => {
    const hash = await hashPassword("CupidTest!2026");
    assert.notEqual(hash, "CupidTest!2026");
    assert.equal(await verifyPassword("CupidTest!2026", hash), true);
    assert.equal(await verifyPassword("WrongPassword1", hash), false);
  });

  it("generates unique tokens and deterministic SHA-256 hashes", () => {
    const t1 = generateSecureToken(32);
    const t2 = generateSecureToken(32);
    assert.notEqual(t1, t2);
    assert.equal(hashToken(t1), hashToken(t1));
    assert.notEqual(hashToken(t1), hashToken(t2));
  });

  it("rejects underage registrations (<18)", () => {
    const underYear = new Date().getFullYear() - 16;
    const res = registerSchema.safeParse({
      email: "teen@university.edu",
      password: "Password123",
      fullName: "Young Student",
      dateOfBirth: `${underYear}-06-15`,
      university: "Horizon State",
      agreeToGuidelines: true,
    });
    assert.equal(res.success, false);
  });

  it("accepts valid 18+ registrations", () => {
    const adultYear = new Date().getFullYear() - 21;
    const res = registerSchema.safeParse({
      email: "student@university.edu",
      password: "Password123",
      fullName: "Alex Rivera",
      dateOfBirth: `${adultYear}-01-15`,
      university: "Horizon State University",
      agreeToGuidelines: true,
    });
    assert.equal(res.success, true);
    assert.ok(calculateAge(`${adultYear}-01-15`) >= 18);
  });

  it("sorts match pair IDs canonically", () => {
    assert.deepEqual(sortPairIds("z_user", "a_user"), ["a_user", "z_user"]);
    assert.deepEqual(sortPairIds("a_user", "z_user"), ["a_user", "z_user"]);
  });
});
