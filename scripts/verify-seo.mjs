import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_URL, getAllIndexableRoutes, validateCatalogSeo } from "../shared/gameSeoData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "frontend", "dist");

const errors = [];
const catalogErrors = validateCatalogSeo();
errors.push(...catalogErrors);

const routes = getAllIndexableRoutes();
const routeSet = new Set(routes.map((r) => r.path));
const validInternalPaths = new Set([...routeSet, "/favorites", "/recent"]);
const seenTitles = new Map();
const seenDescs = new Map();
const ogChecked = new Set();

for (const r of routes) {
  const htmlPath =
    r.path === "/"
      ? path.join(distDir, "index.html")
      : path.join(distDir, r.path.replace(/^\//, ""), "index.html");

  if (!fs.existsSync(htmlPath)) {
    errors.push(`Missing prerendered HTML for ${r.path}: ${htmlPath}`);
    continue;
  }

  const html = fs.readFileSync(htmlPath, "utf8");
  if (html.includes("<!--SEO_HEAD_START-->") || html.includes("<!--SSR_OUTLET-->")) {
    errors.push(`Unreplaced SSR placeholder in ${r.path}`);
  }
  if (/<div id="root"><\/div>/.test(html)) {
    errors.push(`Empty #root in ${r.path}`);
  }

  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  if (!titleMatch) errors.push(`Missing <title> on ${r.path}`);
  else {
    if (seenTitles.has(titleMatch[1])) {
      errors.push(`Duplicate title "${titleMatch[1]}" on ${r.path} and ${seenTitles.get(titleMatch[1])}`);
    }
    seenTitles.set(titleMatch[1], r.path);
  }

  const descMatch = html.match(/<meta name="description" content="([^"]*)"/);
  if (!descMatch || !descMatch[1].trim()) errors.push(`Missing meta description on ${r.path}`);
  else {
    if (seenDescs.has(descMatch[1])) {
      errors.push(`Duplicate meta description on ${r.path} and ${seenDescs.get(descMatch[1])}`);
    }
    seenDescs.set(descMatch[1], r.path);
  }

  const canonMatch = html.match(/<link rel="canonical" href="([^"]+)"/);
  const expectedCanon = `${SITE_URL}${r.path}`;
  if (!canonMatch || canonMatch[1] !== expectedCanon) {
    errors.push(`Canonical mismatch on ${r.path}: got ${canonMatch?.[1]} expected ${expectedCanon}`);
  }

  if (/content="noindex/i.test(html)) {
    errors.push(`Unexpected noindex on indexable route ${r.path}`);
  }

  if (!/<h1[\s>]/i.test(html)) {
    errors.push(`Missing <h1> on ${r.path}`);
  }

  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  if (ldMatches.length === 0) {
    errors.push(`Missing JSON-LD structured data on ${r.path}`);
  }
  for (const m of ldMatches) {
    try {
      JSON.parse(m[1]);
    } catch (e) {
      errors.push(`Invalid JSON-LD on ${r.path}: ${e.message}`);
    }
  }

  const ogMatch = html.match(/<meta property="og:image" content="([^"]+)"/);
  if (!ogMatch) {
    errors.push(`Missing og:image on ${r.path}`);
  } else {
    const rel = ogMatch[1].replace(SITE_URL, "").replace(/^\//, "");
    if (!ogChecked.has(rel)) {
      ogChecked.add(rel);
      if (!fs.existsSync(path.join(distDir, rel))) {
        errors.push(`Missing OG image file in dist: ${rel}`);
      }
    }
  }

  // Verify internal href links in body
  for (const hm of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    const href = hm[1];
    if (
      href === "/sitemap.xml" ||
      href === "/robots.txt" ||
      href === "/manifest.webmanifest" ||
      /\.(svg|png|ttf|woff2|css|js|ico)$/i.test(href) ||
      href.startsWith("/assets/")
    ) {
      const assetPath = path.join(distDir, href.replace(/^\//, ""));
      if (!fs.existsSync(assetPath)) {
        errors.push(`Missing linked static file "${href}" on ${r.path}`);
      }
      continue;
    }
    if (!validInternalPaths.has(href)) {
      errors.push(`Broken internal link "${href}" found on ${r.path}`);
    }
  }
}

// Check noindex utility pages
for (const utilPath of ["/favorites", "/recent"]) {
  const utilFile = path.join(distDir, utilPath.replace(/^\//, ""), "index.html");
  if (!fs.existsSync(utilFile)) errors.push(`Missing utility HTML ${utilPath}`);
  else {
    const html = fs.readFileSync(utilFile, "utf8");
    if (!/content="noindex/i.test(html)) errors.push(`${utilPath} is missing noindex directive`);
  }
}

// Check 404.html
const nfPath = path.join(distDir, "404.html");
if (!fs.existsSync(nfPath)) errors.push("Missing 404.html");
else {
  const nf = fs.readFileSync(nfPath, "utf8");
  if (!/content="noindex/i.test(nf)) errors.push("404.html is missing noindex directive");
}

// Check robots.txt and sitemaps
const robotsPath = path.join(distDir, "robots.txt");
if (!fs.existsSync(robotsPath)) errors.push("Missing robots.txt");
else {
  const rb = fs.readFileSync(robotsPath, "utf8");
  if (!rb.includes(`Sitemap: ${SITE_URL}/sitemap.xml`)) {
    errors.push("robots.txt missing Sitemap reference");
  }
}

for (const sm of ["sitemap.xml", "sitemap-pages.xml", "sitemap-categories.xml", "sitemap-games.xml", "sitemap-guides.xml"]) {
  const smPath = path.join(distDir, sm);
  if (!fs.existsSync(smPath)) {
    errors.push(`Missing ${sm}`);
    continue;
  }
  const xml = fs.readFileSync(smPath, "utf8");
  for (const loc of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const u = loc[1];
    if (!u.startsWith(SITE_URL)) errors.push(`Invalid sitemap URL ${u} in ${sm}`);
    if (sm !== "sitemap.xml") {
      const p = u.slice(SITE_URL.length) || "/";
      if (!routeSet.has(p)) errors.push(`Sitemap ${sm} references non-indexable route ${p}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`SEO verification FAILED with ${errors.length} error(s):`);
  for (const e of errors.slice(0, 30)) console.error("  -", e);
  process.exit(1);
}

console.log(`SEO verification PASSED: ${routes.length} pages, ${ogChecked.size} OG images, 5 sitemaps, 0 broken links, 0 duplicate titles/descriptions.`);
