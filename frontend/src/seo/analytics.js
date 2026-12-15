// Configurable privacy-first analytics integration for PlayFree Games.
// Uses existing GTM dataLayer plus optional GA4 (VITE_GA_MEASUREMENT_ID)
// and Cloudflare Web Analytics (VITE_CF_BEACON_TOKEN) configured via env vars.

let initialized = false;

export function initAnalytics() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  const gaId = (import.meta.env.VITE_GA_MEASUREMENT_ID || "").trim();
  const cfToken = (import.meta.env.VITE_CF_BEACON_TOKEN || "").trim();

  if (gaId && /^G-[A-Z0-9]+$/i.test(gaId)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag =
      window.gtag ||
      function gtag() {
        window.dataLayer.push(arguments);
      };
    window.gtag("config", gaId, { anonymize_ip: true, send_page_view: true });
    if (!document.querySelector(`script[src*="gtag/js?id=${gaId}"]`)) {
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(s);
    }
  }

  if (cfToken && /^[a-f0-9]{16,64}$/i.test(cfToken)) {
    if (!document.querySelector('script[src*="static.cloudflareinsights.com"]')) {
      const s = document.createElement("script");
      s.defer = true;
      s.src = "https://static.cloudflareinsights.com/beacon.min.js";
      s.setAttribute("data-cf-beacon", JSON.stringify({ token: cfToken }));
      document.head.appendChild(s);
    }
  }
}

export function trackPageView(path, title) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "page_view",
    page_path: path,
    page_title: title,
  });
  if (typeof window.gtag === "function") {
    window.gtag("event", "page_view", {
      page_path: path,
      page_title: title,
    });
  }
}

export function trackEvent(eventName, params = {}) {
  if (typeof window === "undefined") return;
  const safeParams = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && typeof v !== "object") {
      safeParams[k] = v;
    }
  }
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...safeParams });
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, safeParams);
  }
}
