import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defaultDataDir } from "@mehub/db";

export type ServerConfig = {
  host: string;
  port: number;
  dataDir: string;
  dbPath: string;
  accessToken: string | null;
  webDist: string;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const dataDir = env.MEHUB_DATA_DIR?.trim() || defaultDataDir(os.homedir());
  const here = path.dirname(fileURLToPath(import.meta.url));
  return {
    host: env.MEHUB_HOST?.trim() || "0.0.0.0",
    port: Number(env.MEHUB_PORT || 8787),
    dataDir,
    dbPath: path.join(dataDir, "mehub.sqlite"),
    accessToken: env.MEHUB_ACCESS_TOKEN?.trim() || null,
    webDist: env.MEHUB_WEB_DIST?.trim() || path.resolve(here, "../../web/dist"),
  };
}
