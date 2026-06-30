#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");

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

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
}

function assertNonEmptyFile(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} not found: ${filePath}`);
  }
  const stat = fs.statSync(filePath);
  if (!stat.isFile() || stat.size <= 0) {
    throw new Error(`${label} is not a non-empty file: ${filePath}`);
  }
  return stat;
}

function copyImage(source, target, label) {
  assertNonEmptyFile(source, `${label} source image`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  assertNonEmptyFile(target, `${label} result image`);
}

function runNode(script, args, label) {
  const result = spawnSync(process.execPath, [path.join(PROJECT_ROOT, "tools", script), ...args], {
    cwd: PROJECT_ROOT,
    encoding: "utf8"
  });
  if (result.status !== 0) {
    throw new Error(`${label} failed with code ${result.status}\n${result.stdout || ""}\n${result.stderr || ""}`.trim());
  }
  return result.stdout.trim();
}

function writeFinalSummary(resultDir, manifest, checks) {
  const summaryPath = path.resolve(PROJECT_ROOT, manifest.summary_markdown || path.join(resultDir, "summary.md"));
  const lines = [
    "# Finalized Partner Result",
    "",
    `- Result folder: ${resultDir}`,
    `- JSON folder: ${manifest.json_dir}`,
    `- Prompt folder: ${manifest.prompts_dir}`,
    `- Image folder: ${manifest.images_dir}`,
    `- Report folder: ${manifest.reports_dir}`,
    "",
    "## Images",
    "",
    `- Spouse image: ${manifest.spouse_image_png} (${checks.spouse_image_bytes} bytes)`,
    `- Recent connection image: ${manifest.recent_connection_image_png} (${checks.recent_connection_image_bytes} bytes)`,
    "",
    "## Reports",
    "",
    `- Markdown: ${manifest.reading_markdown}`,
    `- HTML: ${manifest.reading_html}`,
    `- PDF: ${manifest.reading_pdf} (${checks.pdf_bytes} bytes)`,
    "",
    "## Policy",
    "",
    "- Images are fictional symbolic portraits generated from the local prompt artifacts.",
    "- Reports are symbolic interpretation artifacts, not factual prediction or real-person identification."
  ];
  fs.mkdirSync(path.dirname(summaryPath), { recursive: true });
  fs.writeFileSync(summaryPath, `${lines.join("\n")}\n`, "utf8");
}

const args = parseArgs(process.argv);
if (!args["result-dir"]) {
  throw new Error("Usage: node tools/Finalize-PartnerResult.mjs --result-dir <result-folder> --spouse-image <file> --recent-image <file> [--skip-pdf]");
}

const resultDir = path.resolve(args["result-dir"]);
const manifestPath = path.join(resultDir, "json", "manifest.json");
if (!fs.existsSync(manifestPath)) {
  throw new Error(`Manifest not found: ${manifestPath}. Run Build-PartnerProfiles.mjs first.`);
}

const manifest = readJson(manifestPath);
if (!manifest.summary_markdown) {
  manifest.summary_markdown = path.join(manifest.output_dir || path.relative(PROJECT_ROOT, resultDir), "summary.md");
}
const spouseTarget = path.resolve(PROJECT_ROOT, manifest.spouse_image_png);
const recentTarget = path.resolve(PROJECT_ROOT, manifest.recent_connection_image_png);

if (args["spouse-image"]) {
  copyImage(path.resolve(args["spouse-image"]), spouseTarget, "spouse");
} else {
  assertNonEmptyFile(spouseTarget, "spouse result image");
}

if (args["recent-image"]) {
  copyImage(path.resolve(args["recent-image"]), recentTarget, "recent connection");
} else {
  assertNonEmptyFile(recentTarget, "recent connection result image");
}

const readingOutput = runNode("Build-PartnerReading.mjs", ["--result-dir", resultDir], "Reading build");
let pdfOutput = "";
if (!args["skip-pdf"]) {
  pdfOutput = runNode("Export-PartnerReadingPdf.mjs", ["--result-dir", resultDir], "PDF export");
}

const spouseStat = assertNonEmptyFile(spouseTarget, "spouse result image");
const recentStat = assertNonEmptyFile(recentTarget, "recent connection result image");
const finalManifest = { ...manifest, ...readJson(manifestPath) };
if (!finalManifest.summary_markdown) {
  finalManifest.summary_markdown = path.join(finalManifest.output_dir || path.relative(PROJECT_ROOT, resultDir), "summary.md");
}
const pdfPath = path.resolve(PROJECT_ROOT, finalManifest.reading_pdf);
const pdfStat = args["skip-pdf"] ? { size: 0 } : assertNonEmptyFile(pdfPath, "partner reading PDF");

writeFinalSummary(resultDir, finalManifest, {
  spouse_image_bytes: spouseStat.size,
  recent_connection_image_bytes: recentStat.size,
  pdf_bytes: pdfStat.size
});
fs.writeFileSync(manifestPath, `${JSON.stringify(finalManifest, null, 2)}\n`, "utf8");

console.log(readingOutput);
if (pdfOutput) console.log(pdfOutput);
console.log(`Finalized result folder: ${resultDir}`);
console.log(`Spouse image: ${spouseTarget}`);
console.log(`Recent connection image: ${recentTarget}`);
if (!args["skip-pdf"]) console.log(`PDF: ${pdfPath}`);
