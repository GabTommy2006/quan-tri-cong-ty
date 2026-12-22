import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { db } from "@/lib/db";

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MINUTES = 15;

type LoginAttempt = { attempts: number; windowStartedAt: Date };

export type LoginVerificationResult =
  | {
      status: "OK";
      user: { id: string; name: string; role: Role };
    }
  | {
      status: "LOCKED";
      retryAfterMinutes: number;
    }
  | {
      status: "INVALID_CREDENTIALS";
    };

export async function verifyLoginCredentials(
  email: string,
  password: string
): Promise<LoginVerificationResult> {
  const user = await db.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true, name: true, isActive: true, passwordHash: true, role: true },
  });

  if (!user?.isActive || !user.passwordHash) {
    return { status: "INVALID_CREDENTIALS" };
  }

  // Reserve an attempt in PostgreSQL before running bcrypt, including concurrent requests.
  const [attempt] = await db.$queryRaw<LoginAttempt[]>`
    INSERT INTO "LoginAttempt" ("userId", "attempts", "windowStartedAt")
    VALUES (${user.id}, 1, timezone('UTC', statement_timestamp()))
    ON CONFLICT ("userId") DO UPDATE SET
      "attempts" = CASE
        WHEN "LoginAttempt"."windowStartedAt" <= EXCLUDED."windowStartedAt" - make_interval(mins => ${LOGIN_WINDOW_MINUTES}::int)
        THEN 1 ELSE "LoginAttempt"."attempts" + 1 END,
      "windowStartedAt" = CASE
        WHEN "LoginAttempt"."windowStartedAt" <= EXCLUDED."windowStartedAt" - make_interval(mins => ${LOGIN_WINDOW_MINUTES}::int)
        THEN EXCLUDED."windowStartedAt" ELSE "LoginAttempt"."windowStartedAt" END
    WHERE "LoginAttempt"."attempts" < ${MAX_LOGIN_ATTEMPTS}
      OR "LoginAttempt"."windowStartedAt" <= EXCLUDED."windowStartedAt" - make_interval(mins => ${LOGIN_WINDOW_MINUTES}::int)
    RETURNING "attempts", "windowStartedAt"
  `;

  if (!attempt) {
    const existing = await db.loginAttempt.findUnique({
      where: { userId: user.id },
      select: { windowStartedAt: true },
    });

    const elapsedMs = existing
      ? Date.now() - existing.windowStartedAt.getTime()
      : 0;
    const remainingMs = Math.max(
      60_000,
      LOGIN_WINDOW_MINUTES * 60_000 - elapsedMs
    );
    const retryAfterMinutes = Math.max(1, Math.ceil(remainingMs / 60_000));

    return { status: "LOCKED", retryAfterMinutes };
  }

  if (!(await bcrypt.compare(password, user.passwordHash))) {
    return { status: "INVALID_CREDENTIALS" };
  }

  // Preserve any newer attempts reserved by requests that arrived during bcrypt.
  await db.$executeRaw`
    DELETE FROM "LoginAttempt"
    WHERE "userId" = ${user.id}
      AND "attempts" = ${attempt.attempts}
      AND "windowStartedAt" = timezone('UTC', ${attempt.windowStartedAt}::timestamptz)
  `;

  return {
    status: "OK",
    user: { id: user.id, name: user.name, role: user.role },
  };
}
