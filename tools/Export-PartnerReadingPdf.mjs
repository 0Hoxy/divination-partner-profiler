#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

function findBrowser(explicit) {
  const candidates = [
    explicit,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "google-chrome",
    "chromium-browser",
    "chromium",
    "msedge",
    "chrome"
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (candidate.includes(path.sep) && fs.existsSync(candidate)) return candidate;
    if (!candidate.includes(path.sep)) {
      const check = spawnSync(process.platform === "win32" ? "where" : "which", [candidate], { encoding: "utf8" });
      if (check.status === 0) return check.stdout.split(/\r?\n/).find(Boolean).trim();
    }
  }
  return null;
}

function fileUri(filePath) {
  const resolved = path.resolve(filePath);
  const prefix = process.platform === "win32" ? "file:///" : "file://";
  return prefix + resolved.replace(/\\/g, "/").split("/").map((part, index) => {
    if (index === 0 && part === "") return "";
    return encodeURIComponent(part);
  }).join("/");
}

const args = parseArgs(process.argv);
if (!args["result-dir"]) {
  throw new Error("Usage: node tools/Export-PartnerReadingPdf.mjs --result-dir <result-folder> [--browser-path <chrome-or-edge>]");
}

const resultDir = path.resolve(args["result-dir"]);
const reportsDir = path.join(resultDir, "reports");
const htmlPath = fs.existsSync(path.join(reportsDir, "partner-reading.html"))
  ? path.join(reportsDir, "partner-reading.html")
  : path.join(resultDir, "partner-reading.html");
if (!fs.existsSync(htmlPath)) {
  throw new Error(`HTML file not found: ${htmlPath}`);
}

fs.mkdirSync(reportsDir, { recursive: true });
const pdfPath = path.join(reportsDir, args["pdf-file"] || "partner-reading.pdf");
const userDataDir = path.join(reportsDir, ".browser-pdf-profile");
fs.mkdirSync(userDataDir, { recursive: true });

const browser = findBrowser(args["browser-path"]);
if (!browser) {
  throw new Error("Could not find Chrome, Edge, or Chromium. Pass --browser-path explicitly.");
}

const run = spawnSync(browser, [
  "--headless=new",
  "--disable-gpu",
  "--disable-gpu-compositing",
  "--disable-background-networking",
  "--disable-sync",
  "--disable-extensions",
  "--metrics-recording-only",
  "--no-first-run",
  "--no-default-browser-check",
  "--no-sandbox",
  "--allow-file-access-from-files",
  "--run-all-compositor-stages-before-draw",
  "--virtual-time-budget=1000",
  `--user-data-dir=${userDataDir}`,
  `--print-to-pdf=${pdfPath}`,
  fileUri(htmlPath)
], {
  encoding: "utf8",
  timeout: Number(args["timeout-ms"] || 45000)
});

if (run.status !== 0 && !fs.existsSync(pdfPath)) {
  throw new Error(`Browser PDF export failed with code ${run.status}: ${run.stderr || run.stdout}`);
}

const stat = fs.statSync(pdfPath);
if (stat.size <= 0) {
  throw new Error(`PDF was created but is empty: ${pdfPath}`);
}

console.log(`Wrote ${pdfPath}`);
console.log(`Bytes ${stat.size}`);
if (run.status !== 0) {
  console.log(`Browser exited non-zero or timed out after PDF creation; accepted existing non-empty PDF. status=${run.status} signal=${run.signal || ""}`);
}
