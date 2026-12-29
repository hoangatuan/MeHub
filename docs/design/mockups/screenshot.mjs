#!/usr/bin/env node
/**
 * Renders mockup HTML to PNG screenshots via Chrome headless CDP.
 * Usage: node docs/design/mockups/screenshot.mjs
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import net from "node:net";
import http from "node:http";

const root = dirname(fileURLToPath(import.meta.url));
const outDir = join(root, "screenshots");
mkdirSync(outDir, { recursive: true });

const chromeBin =
  process.env.CHROME_PATH ||
  [
    "/usr/local/bin/google-chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium-browser",
  ].find((p) => existsSync(p));

if (!chromeBin) {
  console.error("Chrome not found");
  process.exit(1);
}

const shots = [
  { file: "today.html", name: "today", width: 1440, height: 980 },
  { file: "tasks.html", name: "tasks", width: 1440, height: 920 },
  { file: "goals.html", name: "goals", width: 1440, height: 980 },
  { file: "focus.html", name: "focus", width: 1440, height: 900 },
  { file: "habits.html", name: "habits", width: 1440, height: 980 },
  { file: "review.html", name: "review", width: 1440, height: 920 },
  { file: "insights.html", name: "insights", width: 1440, height: 980 },
  { file: "settings.html", name: "settings", width: 1440, height: 900 },
  { file: "today-phone.html", name: "today-phone", width: 390, height: 844 },
  { file: "focus-phone.html", name: "focus-phone", width: 390, height: 844 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getFreePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on("error", reject);
  });
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on("error", reject);
  });
}

class CdpSession {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (event) => {
      const text = typeof event.data === "string" ? event.data : Buffer.from(event.data).toString();
      const msg = JSON.parse(text);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout: ${method}`));
        }
      }, 30000);
    });
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      /* ignore */
    }
  }
}

async function waitForPageTarget(port, attempts = 50) {
  for (let i = 0; i < attempts; i++) {
    try {
      const list = await httpGetJson(`http://127.0.0.1:${port}/json/list`);
      const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch {
      /* retry */
    }
    await sleep(200);
  }
  throw new Error("No page target");
}

const port = await getFreePort();
const userData = join(tmpdir(), `mehub-cdp-${process.pid}`);
mkdirSync(userData, { recursive: true });

const chrome = spawn(
  chromeBin,
  [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--hide-scrollbars",
    "--font-render-hinting=none",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userData}`,
    "--remote-allow-origins=*",
    "about:blank",
  ],
  { stdio: ["ignore", "pipe", "pipe"] }
);

let chromeErr = "";
chrome.stderr.on("data", (d) => {
  chromeErr += d.toString();
});

try {
  const pageTarget = await waitForPageTarget(port);
  const cdp = new CdpSession(pageTarget.webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send("Page.enable");

  for (const shot of shots) {
    const htmlPath = join(root, shot.file);
    const url = pathToFileURL(htmlPath).href;
    const png = join(outDir, `${shot.name}.png`);
    process.stdout.write(`capture ${shot.name}… `);

    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: shot.width,
      height: shot.height,
      deviceScaleFactor: 2,
      mobile: shot.width < 500,
    });

    await cdp.send("Page.navigate", { url });
    await sleep(800);

    // Measure full document height so tall screens (goals/habits/insights) are not cropped.
    const metrics = await cdp.send("Runtime.evaluate", {
      expression: `(() => {
        const el = document.documentElement;
        const body = document.body;
        return Math.max(
          el.scrollHeight, el.offsetHeight, el.clientHeight,
          body ? body.scrollHeight : 0, body ? body.offsetHeight : 0
        );
      })()`,
      returnByValue: true,
    });
    const fullHeight = Math.max(shot.height, Number(metrics.result?.value) || shot.height);
    if (fullHeight > shot.height && shot.width >= 500) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: shot.width,
        height: fullHeight,
        deviceScaleFactor: 2,
        mobile: false,
      });
      await sleep(200);
    }

    const { data } = await cdp.send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: true,
    });
    const buf = Buffer.from(data, "base64");
    writeFileSync(png, buf);
    console.log(`${Math.round(buf.length / 1024)} KB`);
  }

  cdp.close();
} catch (err) {
  console.error(err);
  console.error(chromeErr.slice(-2000));
  chrome.kill("SIGKILL");
  process.exit(1);
}

chrome.kill("SIGTERM");
await sleep(400);
chrome.kill("SIGKILL");
console.log("wrote", shots.length, "screenshots →", outDir);
console.log(readdirSync(outDir).join("\n"));
