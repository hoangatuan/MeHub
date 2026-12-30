import { serve } from "@hono/node-server";
import { createApp } from "@mehub/core";
import { createSqliteUnitOfWork, openDatabase } from "@mehub/db";
import { createHttpApp } from "./app-http.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const db = openDatabase(config.dbPath);
const app = createApp(createSqliteUnitOfWork(db));
const http = createHttpApp(app, config);

serve({ fetch: http.fetch, hostname: config.host, port: config.port }, (info) => {
  console.log(`MeHub listening on http://${config.host}:${info.port}`);
  console.log(`Data directory: ${config.dataDir}`);
  console.log(`Database: ${config.dbPath}`);
  if (config.accessToken) {
    console.log("Access token required (MEHUB_ACCESS_TOKEN)");
  } else {
    console.log("No access token set — reachable clients can use the API");
  }
  console.log("Phones on the LAN: open http://<this-machine-lan-ip>:" + info.port);
});
