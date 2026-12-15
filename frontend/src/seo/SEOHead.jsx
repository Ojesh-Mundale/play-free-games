import { useEffect } from "react";
import { SITE_NAME } from "../../../shared/gameSeoData.js";

function escapeAttr(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeScriptJson(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

export function buildHeadMarkup(route) {
  const robots = route.noindex ? "noindex, follow" : "index, follow, max-image-preview:large";
  const tags = [
    `<title>${escapeAttr(route.title)}</title>`,
    `<meta name="description" content="${escapeAttr(route.description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<meta name="theme-color" content="#ffda57" />`,
    `<link rel="canonical" href="${escapeAttr(route.canonicalUrl)}" />`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml" />`,
    `<link rel="icon" href="/favicon-32x32.png" sizes="32x32" type="image/png" />`,
    `<link rel="icon" href="/favicon-16x16.png" sizes="16x16" type="image/png" />`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />`,
    `<link rel="manifest" href="/manifest.webmanifest" />`,
    `<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}" />`,
    `<meta property="og:type" content="${escapeAttr(route.ogType || "website")}" />`,
    `<meta property="og:title" content="${escapeAttr(route.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(route.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(route.canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeAttr(route.ogImage)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(route.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(route.description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(route.ogImage)}" />`,
  ];

  for (const schema of route.schemas || []) {
    tags.push(
      `<script type="application/ld+json" data-seo-ld="1">${escapeScriptJson(schema)}</script>`,
    );
  }

  return tags.join("\n    ");
}

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export default function SEOHead({ route }) {
  useEffect(() => {
    if (!route || typeof document === "undefined") return;
    document.title = route.title;
    const robots = route.noindex ? "noindex, follow" : "index, follow, max-image-preview:large";

    upsertMeta("name", "description", route.description);
    upsertMeta("name", "robots", robots);
    upsertLink("canonical", route.canonicalUrl);

    upsertMeta("property", "og:type", route.ogType || "website");
    upsertMeta("property", "og:title", route.title);
    upsertMeta("property", "og:description", route.description);
    upsertMeta("property", "og:url", route.canonicalUrl);
    upsertMeta("property", "og:image", route.ogImage);

    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", route.title);
    upsertMeta("name", "twitter:description", route.description);
    upsertMeta("name", "twitter:image", route.ogImage);

    // Replace existing JSON-LD tags cleanly without accumulating duplicates
    document.head.querySelectorAll('script[data-seo-ld="1"]').forEach((node) => node.remove());
    for (const schema of route.schemas || []) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-seo-ld", "1");
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    }
  }, [route]);

  return null;
}
