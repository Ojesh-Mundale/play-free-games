import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "./style.css";

const rootEl = document.getElementById("root");
const appEl = (
  <App
    initialPath={window.location.pathname}
    initialSearch={window.location.search}
  />
);

if (rootEl.hasChildNodes()) {
  hydrateRoot(rootEl, appEl);
} else {
  createRoot(rootEl).render(appEl);
}
