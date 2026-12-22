import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SESSION_DURATION_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "./auth-token";

describe("auth-token HMAC-SHA256", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("signs and verifies a valid session token", async () => {
    const token = await signSessionToken({ userId: "usr_123", roleCode: "GD" });
    const payload = await verifySessionToken(token);

    expect(payload).not.toBeNull();
    expect(payload?.userId).toBe("usr_123");
    expect(payload?.roleCode).toBe("GD");
    expect(payload?.exp).toBeGreaterThan(Date.now());
  });

  it("rejects a token with a tampered payload", async () => {
    const token = await signSessionToken({ userId: "usr_123", roleCode: "NV" });
    const [, signature] = token.split(".");
    const forgedPayload = Buffer.from(
      JSON.stringify({
        userId: "usr_123",
        roleCode: "GD",
        exp: Date.now() + 60_000,
      })
    )
      .toString("base64url");

    const verified = await verifySessionToken(`${forgedPayload}.${signature}`);
    expect(verified).toBeNull();
  });

  it("rejects malformed or missing tokens", async () => {
    expect(await verifySessionToken(null)).toBeNull();
    expect(await verifySessionToken("")).toBeNull();
    expect(await verifySessionToken("not-a-valid-token")).toBeNull();
    expect(await verifySessionToken("abc.def.ghi")).toBeNull();
  });

  it("rejects expired tokens", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));

    const token = await signSessionToken({ userId: "usr_123", roleCode: "TP" });
    expect(await verifySessionToken(token)).not.toBeNull();

    vi.advanceTimersByTime((SESSION_DURATION_SECONDS + 10) * 1000);
    expect(await verifySessionToken(token)).toBeNull();
  });
});
