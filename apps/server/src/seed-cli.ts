import os from "node:os";
import { asLocalDate, createApp } from "@mehub/core";
import { createSqliteUnitOfWork, openDatabase, seedDemoData } from "@mehub/db";
import { loadConfig } from "./config.js";

const config = loadConfig();
const db = openDatabase(config.dbPath);
const uow = createSqliteUnitOfWork(db);
const app = createApp(uow);

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const localDate = asLocalDate(
  new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date()),
);

seedDemoData(uow, { localDate, timeZoneId: tz, actor: "seed" });
console.log(`Seeded demo data into ${config.dbPath}`);
console.log(`Local date used: ${localDate} (${tz})`);
console.log(`Open tasks: ${app.openTaskCount()}`);
db.close();
void os;
