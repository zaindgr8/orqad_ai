#!/usr/bin/env node
// Builds the stand-alone Orqad AI landing site (deployed to Vercel), ready for search engines:
//   1. builds the UI with the landing's public addresses baked in,
//   2. adds canonical, social-card and structured-data tags to <head>,
//   3. writes robots.txt, sitemap.xml and vercel.json,
//   4. prerenders each public page into its own HTML file, so crawlers that do not run
//      JavaScript (social previews, most AI crawlers) still read the full page,
//   5. captures og-image.png from the rendered hero.
//
// Usage: node scripts/build-landing.mjs <outDir>
// Env:   ORQAD_SITE_URL (default https://orqadai.devmatesolutions.com)
//        ORQAD_APP_URL  (required: the running Orqad app, e.g. the ngrok address)
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const uiDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const landingDir = path.join(uiDir, "landing");
const outDir = path.resolve(process.argv[2] ?? path.join(uiDir, "dist-landing"));
const siteUrl = (process.env.ORQAD_SITE_URL ?? "https://orqadai.devmatesolutions.com").replace(/\/+$/, "");
const appUrl = (process.env.ORQAD_APP_URL ?? "").replace(/\/+$/, "");
if (!appUrl) {
  console.error("Set ORQAD_APP_URL to the running Orqad app's public address.");
  process.exit(1);
}

const fill = (text) =>
  text
    .replaceAll("__SITE_URL__", siteUrl)
    .replaceAll("__APP_URL__", appUrl)
    .replaceAll("__LASTMOD__", new Date().toISOString().slice(0, 10));
const template = (name) => fill(readFileSync(path.join(landingDir, name), "utf8"));

// 1. Build.
const build = spawnSync("npx", ["vite", "build", "--outDir", outDir, "--emptyOutDir"], {
  cwd: uiDir,
  stdio: "inherit",
  env: { ...process.env, VITE_ORQAD_APP_URL: appUrl, VITE_ORQAD_SITE_URL: siteUrl },
});
if (build.status !== 0) process.exit(build.status ?? 1);

// 2-3. Head tags and site files.
const indexPath = path.join(outDir, "index.html");
let html = readFileSync(indexPath, "utf8");
html = html.replace("</title>", `</title>\n${template("seo-head.html")}`);
writeFileSync(path.join(outDir, "robots.txt"), template("robots.txt"));
writeFileSync(path.join(outDir, "sitemap.xml"), template("sitemap.xml"));
writeFileSync(path.join(outDir, "vercel.json"), template("vercel.json"));
writeFileSync(indexPath, html);

// 4-5. Prerender and capture the social card from a local copy of the built site.
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".ico": "image/x-icon" };
const server = createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = path.join(outDir, urlPath);
  if (!file.startsWith(outDir) || !existsSync(file) || statSync(file).isDirectory()) file = indexPath;
  res.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const { chromium } = await import("playwright");
// Prefer Playwright's own browser; fall back to the installed Google Chrome.
const browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  // Font requests to Google can be slow or blocked; the page falls back to the bundled font.
  await page.goto(`${origin}/`, { waitUntil: "networkidle", timeout: 60_000 });
  await page.waitForSelector("#orqad-hero-title", { timeout: 30_000 });
  await page.evaluate(() => document.querySelectorAll(".orqad-reveal").forEach((n) => n.classList.add("is-revealed")));
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, "og-image.png"), clip: { x: 0, y: 0, width: 1200, height: 630 } });

  // Read every page before saving any: the local server falls back to index.html.
  const shell = readFileSync(indexPath, "utf8");
  const prerender = async (urlPath, readySelector) => {
    await page.goto(`${origin}${urlPath}`, { waitUntil: "networkidle", timeout: 60_000 });
    await page.waitForSelector(readySelector, { timeout: 30_000 });
    await page.evaluate(() => document.querySelectorAll(".orqad-reveal").forEach((n) => n.classList.add("is-revealed")));
    const rootHtml = await page.evaluate(() => document.getElementById("root").innerHTML);
    return shell.replace('<div id="root"></div>', () => `<div id="root">${rootHtml}</div>`);
  };
  const homeHtml = await prerender("/", "#orqad-hero-title");

  const salesPath = "/solutions/sales-marketing";
  const salesTitle = "AI Sales and Marketing Team | Orqad AI";
  const salesDescription = "A ready-made AI sales and marketing team that watches your market, drafts posts and follows up with leads, then waits for your approval.";
  const salesHtml = (await prerender(salesPath, "#orqad-sm-title"))
    .replace(/<title>[^<]*<\/title>/, `<title>${salesTitle}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${salesDescription}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${siteUrl}${salesPath}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${siteUrl}${salesPath}`)
    .replace(/(<meta (?:property="og|name="twitter):title" content=")[^"]*/g, `$1${salesTitle}`)
    .replace(/(<meta (?:property="og|name="twitter):description" content=")[^"]*/g, `$1${salesDescription}`);

  writeFileSync(indexPath, homeHtml);
  mkdirSync(path.join(outDir, "solutions"), { recursive: true });
  writeFileSync(path.join(outDir, "solutions", "sales-marketing.html"), salesHtml);
} finally {
  await browser.close();
  server.close();
}
console.log(`Landing site ready in ${outDir}`);
