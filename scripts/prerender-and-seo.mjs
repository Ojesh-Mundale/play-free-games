import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  SITE_URL,
  getAllIndexableRoutes,
  validateCatalogSeo,
} from "../shared/gameSeoData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const frontendDir = path.join(rootDir, "frontend");
const distDir = path.join(frontendDir, "dist");
const ssrDir = path.join(frontendDir, ".ssr-tmp");

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildUrlSetXml(items) {
  const entries = items
    .map(
      (item) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${item.path}`)}</loc>
    <lastmod>${escapeXml(item.lastmod)}</lastmod>
    <changefreq>${escapeXml(item.changefreq)}</changefreq>
    <priority>${escapeXml(item.priority)}</priority>
  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function buildSitemapIndexXml(sitemaps) {
  const entries = sitemaps
    .map(
      (sm) => `  <sitemap>
    <loc>${escapeXml(`${SITE_URL}/${sm.file}`)}</loc>
    <lastmod>${escapeXml(sm.lastmod)}</lastmod>
  </sitemap>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>
`;
}

function maxLastmod(items) {
  return items.reduce((acc, item) => (item.lastmod > acc ? item.lastmod : acc), "2026-12-12");
}

async function run() {
  // 1. Validate catalog SEO metadata before publishing
  const validationErrors = validateCatalogSeo();
  if (validationErrors.length > 0) {
    console.error("SEO catalog validation failed:");
    for (const err of validationErrors) console.error("  -", err);
    process.exit(1);
  }

  // 2. Load client HTML shell and compiled SSR renderer
  const templatePath = path.join(distDir, "index.html");
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Missing client build template at ${templatePath}`);
  }
  const template = fs.readFileSync(templatePath, "utf8");
  const ssrEntryFile = fs
    .readdirSync(ssrDir)
    .find((f) => f.startsWith("entry-server") && (f.endsWith(".js") || f.endsWith(".mjs")));
  if (!ssrEntryFile) {
    throw new Error(`Missing SSR bundle in ${ssrDir}`);
  }
  const { render } = await import(pathToFileURL(path.join(ssrDir, ssrEntryFile)).href);

  // 3. Prerender every indexable route into static HTML files
  const routes = getAllIndexableRoutes();
  const missingOg = [];

  for (const r of routes) {
    const { html, headMarkup, route } = render(r.path);
    const ogRel = route.ogImage.replace(SITE_URL, "").replace(/^\//, "");
    if (!fs.existsSync(path.join(distDir, ogRel))) {
      missingOg.push(ogRel);
    }

    const pageHtml = template
      .replace(/<!--SEO_HEAD_START-->[\s\S]*?<!--SEO_HEAD_END-->/, headMarkup)
      .replace("<!--SSR_OUTLET-->", html);

    const outPath =
      r.path === "/"
        ? path.join(distDir, "index.html")
        : path.join(distDir, r.path.replace(/^\//, ""), "index.html");

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, pageHtml, "utf8");
  }

  // 4. Prerender noindex utility pages (/favorites, /recent) so direct refreshes return 200 + noindex
  for (const utilPath of ["/favorites", "/recent"]) {
    const utilRes = render(utilPath);
    const utilHtml = template
      .replace(/<!--SEO_HEAD_START-->[\s\S]*?<!--SEO_HEAD_END-->/, utilRes.headMarkup)
      .replace("<!--SSR_OUTLET-->", utilRes.html);
    const outPath = path.join(distDir, utilPath.replace(/^\//, ""), "index.html");
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, utilHtml, "utf8");
  }

  // 5. Prerender 404.html for Render Static Site genuine 404 responses
  const notFound = render("/404-not-found");
  const notFoundHtml = template
    .replace(/<!--SEO_HEAD_START-->[\s\S]*?<!--SEO_HEAD_END-->/, notFound.headMarkup)
    .replace("<!--SSR_OUTLET-->", notFound.html);
  fs.writeFileSync(path.join(distDir, "404.html"), notFoundHtml, "utf8");

  // 6. Generate robots.txt (keep /favorites & /recent crawlable so bots see their noindex directive)
  const robotsTxt = `User-agent: *
Allow: /
Disallow: /api/
Disallow: /socket.io/
Disallow: /*?*room=

Sitemap: ${SITE_URL}/sitemap.xml
`;
  fs.writeFileSync(path.join(distDir, "robots.txt"), robotsTxt, "utf8");

  // 6. Generate segmented XML sitemaps + sitemap index
  const groups = {
    games: routes.filter((r) => r.group === "games"),
    categories: routes.filter((r) => r.group === "categories"),
    guides: routes.filter((r) => r.group === "guides"),
    pages: routes.filter((r) => r.group === "pages"),
  };

  const sitemaps = [
    { file: "sitemap-pages.xml", items: groups.pages },
    { file: "sitemap-categories.xml", items: groups.categories },
    { file: "sitemap-games.xml", items: groups.games },
    { file: "sitemap-guides.xml", items: groups.guides },
  ];

  for (const sm of sitemaps) {
    fs.writeFileSync(path.join(distDir, sm.file), buildUrlSetXml(sm.items), "utf8");
  }

  const indexXml = buildSitemapIndexXml(
    sitemaps.map((sm) => ({ file: sm.file, lastmod: maxLastmod(sm.items) })),
  );
  fs.writeFileSync(path.join(distDir, "sitemap.xml"), indexXml, "utf8");

  // 7. Clean up temporary SSR build folder (best-effort on Windows where imported modules stay locked until exit)
  try {
    fs.rmSync(ssrDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 });
  } catch {}

  if (missingOg.length > 0) {
    console.warn("Warning: Missing OG image files:", missingOg);
  }
  console.log(
    `Prerendered ${routes.length} indexable HTML pages + 404.html, robots.txt, and 5 XML sitemaps.`,
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
