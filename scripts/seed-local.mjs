import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

if (process.env.NODE_ENV === "production") {
  console.error("Không thể chạy seed dữ liệu mẫu trong môi trường production.");
  process.exit(1);
}

const localScript = fileURLToPath(new URL("../.local-postgres/local-db.ps1", import.meta.url));
const require = createRequire(import.meta.url);
const prismaPackage = require.resolve("prisma/package.json");
const prismaCli = resolve(dirname(prismaPackage), require(prismaPackage).bin.prisma);
const result = process.platform === "win32" && existsSync(localScript)
  ? spawnSync("pwsh", ["-NoProfile", "-File", localScript, "seed"], { stdio: "inherit" })
  : spawnSync(process.execPath, [prismaCli, "db", "seed"], { stdio: "inherit" });

if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
