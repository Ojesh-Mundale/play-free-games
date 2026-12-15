import React from "react";
import { renderToString } from "react-dom/server";
import App from "./App";
import { resolveRoute } from "./seo/routes";
import { buildHeadMarkup } from "./seo/SEOHead";

export function render(urlPath = "/") {
  const route = resolveRoute(urlPath, "");
  const html = renderToString(<App initialPath={urlPath} initialSearch="" />);
  const headMarkup = buildHeadMarkup(route);
  return {
    html,
    headMarkup,
    statusCode: route.type === "not-found" ? 404 : 200,
    route,
  };
}
